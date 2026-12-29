/* ═════════ 영업정보 확장 (v3.5): 예약 추이 · 여행사 실적 · 노선 수익성 · 주간 · 월간 보고서 ═════════
   자료: 예약 입력 기록(DB.sales — 기준일별), 여행사 실적(DB.agy), 비용 기준(DB.cst), 보고서 의견(DB.rpm). 셋 다 팀 공유로 합쳐짐 */
const SX={rt:'',ym:'',pv:'route',ag:{f:'',t:'',q:'',edit:null},rp:{k:'W',d:'',m:''}};
const PXS=[120,90,60,45,30,21,14,7,3,0];
const sxCanEd=()=>myRole()!=='V';
function sxLegs(a,b,stn,cat){const fa=dstr(a),fb=dstr(b);return genLegs((a-1)*1440,(b+2)*1440).filter(l=>l.date>=fa&&l.date<=fb&&!l.cnl&&l.kind!=='F'&&(!stn||l.from===stn||l.to===stn)&&(!cat||(cat==='dom'?isDom(l):cat==='int'?!isDom(l):cat==='sch'?l.kind==='S':cat==='ns'?l.kind!=='S':catOf(l)==='lh')));}
const ymAdd=(ym,n)=>{let y=+ym.slice(0,4),m=+ym.slice(5,7)-1+n;y+=Math.floor(m/12);m=((m%12)+12)%12;return y+'-'+pad(m+1);};
const ymDays=ym=>{const y=+ym.slice(0,4),m=+ym.slice(5,7)-1;return [Math.round(Date.UTC(y,m,1)/864e5),Math.round(Date.UTC(y,m+1,0)/864e5)];};
const lyKey=l=>l.fn+'|'+dstr(dnum(l.date)-364)+'|'+l.from;
/* 페이스 곡선: 이번 기간(입력 기록) · 전년 같은 편(364일 전) */
function paceCurve(L){let smpN=0;const t0=dnum(today()),cur=PXS.map(()=>({b:0,s:0,n:0})),ly=PXS.map(()=>({b:0,s:0,n:0})),lyS=PXS.map(()=>({b:0,s:0,n:0}));
  for(const l of L){const s=seatsOf(l),dd=dnum(l.date)-t0,h=salesHist(l),hl=lyHist(l);{const k0=h&&Object.keys(h)[0];if(k0&&h[k0].smp)smpN++;}
    PXS.forEach((x,i)=>{const lv=hl?bAt(hl,dstr(dnum(l.date)-364),x):null,reached=dd<=x;
      if(h&&reached){const v=bAt(h,l.date,x);if(v!=null){cur[i].b+=v;cur[i].s+=s;cur[i].n++;if(lv!=null){lyS[i].b+=lv;lyS[i].s+=s;lyS[i].n++;}}}
      if(lv!=null){ly[i].b+=lv;ly[i].s+=s;ly[i].n++;}});}
  // 그래프의 작년 선 = 기간 전체 편(모양 유지), 표의 차이 = 그 시점까지 온 같은 편끼리
  const f=a=>a.map(o=>o.s?o.b/o.s*100:null),lyc=PXS.map((x,i)=>lyS[i].n?lyS[i]:ly[i]),C=f(cur),LF=f(ly),LS=f(lyc),cp=C.map((v,i)=>v!=null&&LS[i]&&LF[i]!=null&&lyS[i].n?LF[i]*v/LS[i]:v);return {cur:C,cp,ly:LF,lys:LS,cn:cur.map(o=>o.n),ln:lyc.map(o=>o.n),smpN};}
/* 묶음별 현재 vs 전년 같은 시점 */
function paceRows(L,keyf){const t0=dnum(today()),m={},tot={k:'합계',n:0,s:0,b:0,lys:0,lyb:0,lyf:0,lyfs:0,p7:0,p14:0,hn:0,tg:0,tgs:0};
  for(const l of L){const h=salesHist(l),e=h?bAt(h,l.date,-1e5):null;const k=keyf(l),r=m[k]=m[k]||{k,n:0,s:0,b:0,lys:0,lyb:0,lyf:0,lyfs:0,p7:0,p14:0,hn:0,tg:0,tgs:0},s=seatsOf(l),dd=Math.max(0,dnum(l.date)-t0);
    for(const o of [r,tot]){o.n++;}
    if(e==null)continue;const hl=lyHist(l),lyd=dstr(dnum(l.date)-364);
    const sm=!!h[Object.keys(h)[0]].smp,at=x=>{let v=null;for(const sn of Object.keys(h).sort()){if(dnum(sn)>t0-x)break;if(h[sn].b!=null)v=h[sn].b;}return v;},a7=at(7),a14=at(14),lv=hl?bAt(hl,lyd,dd):null,lf=hl?bAt(hl,lyd,-1e5):null,t=tgtOf(l)!=null?tgtOf(l):(sm?smpTg(l):null);
    if(sm)tot.smp=(tot.smp||0)+1;for(const o of [r,tot]){o.hn++;o.s+=s;o.b+=e;if(a7!=null)o.p7+=e-a7;if(a14!=null)o.p14+=e-a14;if(lv!=null){o.lyb+=lv;o.lys+=s;}if(lf!=null){o.lyf+=lf;o.lyfs+=s;}if(t!=null){o.tg+=t*s;o.tgs+=s;o.tpg=(o.tpg||0)+(lv!=null&&lf>0&&lv<lf?t*lv/lf:t)*s;}}}
  return {rows:Object.values(m),tot};}
function paceChart(el,P0,tg){let P=P0;const pts=P0.cur.some(v=>v!=null)||P0.ly.some(v=>v!=null);P=Object.assign({},P,{cur:P.cp||P.cur});if(!pts){el.innerHTML='<p class="msg">이 범위에는 기준일 기록이 없습니다. 같은 편의 예약을 서로 다른 날짜에 입력하면(예: 매주 월요일) 출발 며칠 전에 몇 %였는지가 쌓여 곡선이 그려집니다. 작년 같은 편(364일 전, 같은 요일)의 기록이 있으면 함께 표시합니다.</p>';return;}
  const W=Math.max(260,el.clientWidth),Hh=250,ml=38,mr=60,mt=12,mb=30,pw=W-ml-mr,ph=Hh-mt-mb,mx=Math.max(100,...P.cur.concat(P.ly,[tg||0]).filter(v=>v!=null)),ym=Math.ceil(mx/25)*25,X=i=>ml+i/(PXS.length-1)*pw,Y=v=>mt+ph-v/ym*ph;
  let g='';for(let v=0;v<=ym;v+=25)g+=`<line x1="${ml}" x2="${W-mr}" y1="${Y(v)}" y2="${Y(v)}" class="gr${v===0?' ax':''}"/><text x="${ml-6}" y="${Y(v)+4}" class="yl">${v}%</text>`;
  PXS.forEach((x,i)=>{g+=`<text x="${X(i)}" y="${Hh-12}" class="xl">${x===0?'출발일':'D-'+x}</text>`;});
  const ln=(a,cls)=>{let d='',on=false;a.forEach((v,i)=>{if(v==null){on=false;return;}d+=(on?'L':'M')+X(i).toFixed(1)+','+Y(v).toFixed(1);on=true;});return d?`<path class="${cls}" d="${d}"/>`+a.map((v,i)=>v==null?'':`<circle class="${cls}d" cx="${X(i)}" cy="${Y(v)}" r="3.5"/>`).join(''):'';};
  const lastI=a=>{for(let i=a.length-1;i>=0;i--)if(a[i]!=null)return i;return -1;},ic=lastI(P.cur),il=lastI(P.ly);let yc=ic<0?0:Y(P.cur[ic]),yl=il<0?0:Y(P.ly[il]);if(ic>=0&&il>=0&&Math.abs(yc-yl)<14){const m=(yc+yl)/2;if(P.cur[ic]>=P.ly[il]){yc=m-7;yl=m+7;}else{yc=m+7;yl=m-7;}}
  const lab=(a,i,y,cls,t)=>i<0?'':`<text class="pcl ${cls}t" x="${X(i)+7}" y="${y+4}">${t} ${Math.round(a[i])}%</text>`;
  el.innerHTML=`<svg width="${W}" height="${Hh}" role="img" aria-label="출발 전 일수별 예약률 곡선">${g}${tg!=null?`<line class="pctg" x1="${ml}" x2="${W-mr}" y1="${Y(tg)}" y2="${Y(tg)}"/><text class="pcl" x="${ml+6}" y="${Y(tg)-6}">목표 ${Math.round(tg)}%</text>`:''}${ln(P.ly,'pcly')}${ln(P.cur,'pccu')}${lab(P.ly,il,yl,'pcly','작년')}${lab(P.cur,ic,yc,'pccu','올해')}</svg>
   <div class="lgd"><span><i class="sw"></i>올해</span><span><i class="sw ly"></i>작년 같은 편</span>${tg!=null?'<span><i class="sw tick"></i>목표(최종)</span>':''}</div>`;}
function renderPace(){const D=u().ds,[a,b]=dsRange(),L=sxLegs(a,b,D.stn,D.cat),G=paceRows(L,dsKeyFn(SX.pv,D.stn)),T=G.tot;
  if(!SX.ym)SX.ym=ymAdd(today().slice(0,7),1);const [ma,mb]=ymDays(SX.ym),LM=sxLegs(ma,mb,D.stn,D.cat),rts=[...new Set(LM.map(l=>rkOf(l.from,l.to)))].sort();if(SX.rt&&rts.indexOf(SX.rt)<0)SX.rt='';
  $('pcRt').innerHTML='<option value="">전체 노선</option>'+rts.map(r=>`<option${r===SX.rt?' selected':''}>${r}</option>`).join('');$('pcYm').value=SX.ym;
  const LC=SX.rt?LM.filter(l=>rkOf(l.from,l.to)===SX.rt):LM,P=paceCurve(LC);let ts=0,tn=0;for(const l of LC){const t=tgtOf(l)!=null?tgtOf(l):(DB.ui.sample&&!hasRec(DB.sales[l.id])?smpTg(l):null);if(t!=null){ts+=t;tn++;}}const tg=tn?ts/tn:null;
  $('dsState').textContent=`표: 출발 ${dstr(a)} ~ ${dstr(b)} · ${L.length.toLocaleString()}편 중 기록 있는 편 ${T.hn.toLocaleString()}편`+(T.smp?` (예시값 ${T.smp.toLocaleString()}편 포함)`:'')+` · 커브: ${SX.ym} ${SX.rt||'전체 노선'} ${LC.length.toLocaleString()}편`;
  paceChart($('pcC'),P,tg);
  $('pcN').innerHTML=`<table class="slt"><tr><th>시점</th>${PXS.map(x=>`<th>${x===0?'출발일':'D-'+x}</th>`).join('')}</tr><tr><td class="c">올해</td>${P.cur.map((v,i)=>`<td class="c mono">${v==null?'–':Math.round(v)+'%'}<small>${P.cn[i]?P.cn[i]+'편':''}</small></td>`).join('')}</tr><tr><td class="c">작년 같은 편</td>${P.lys.map((v,i)=>`<td class="c mono">${v==null?'–':Math.round(v)+'%'}<small>${P.ln[i]?P.ln[i]+'편':''}</small></td>`).join('')}</tr><tr><td class="c">차이</td>${P.cur.map((v,i)=>{const d=v!=null&&P.lys[i]!=null?v-P.lys[i]:null;return `<td class="c mono ${d==null?'':d<0?'neg':'pos'}">${d==null?'–':sgn(d)+'%p'}</td>`;}).join('')}</tr></table>`;
  const f=(o,x)=>x==='lf'?(o.s?o.b/o.s*100:null):x==='ly'?(o.lys?o.lyb/o.lys*100:null):x==='lyf'?(o.lyfs?o.lyf/o.lyfs*100:null):x==='tg'?(o.tgs?o.tg/o.tgs:null):x==='tp'?(o.tgs?(o.tpg||0)/o.tgs:null):null;
  const line=o=>{const lf=f(o,'lf'),ly=f(o,'ly'),d=lf!=null&&ly!=null?lf-ly:null,tgv=f(o,'tg'),tp=f(o,'tp');return `<tr${o===T?' class="tot"':''}><td>${esc(o.k)}</td><td>${num(o.n)}</td><td>${num(o.hn)}</td><td>${num(o.b)}</td><td>${pct(lf)}</td><td>${pct(ly)}</td><td class="${d==null?'':d<0?'neg':'pos'}">${d==null?'–':sgn(d)+'%p'}</td><td>${pct(f(o,'lyf'))}</td><td>${pct(tgv)}</td><td>${pct(tp)}</td><td class="${tp!=null&&lf!=null?(lf<tp?'neg':'pos'):''}">${tp!=null&&lf!=null?sgn(lf-tp)+'%p':'–'}</td><td>${o.hn?sgn(o.p7):'–'}</td><td>${o.hn?sgn(o.p14):'–'}</td></tr>`;};
  const rows=G.rows.filter(o=>o.hn).sort((x,y)=>(f(x,'lf')-(f(x,'ly')==null?f(x,'lf'):f(x,'ly')))-(f(y,'lf')-(f(y,'ly')==null?f(y,'lf'):f(y,'ly'))));
  $('pcTbl').innerHTML=`<tr><th>${esc($('pcGrp').selectedOptions[0].textContent.replace('별',''))}</th><th>편수</th><th>기록 있는 편</th><th>예약</th><th>현재 예약률</th><th>작년 같은 시점</th><th>차이</th><th>작년 최종</th><th>최종 목표</th><th>목표 페이스</th><th>목표 페이스 대비</th><th>7일 예약 증감</th><th>14일 예약 증감</th></tr>`+(rows.length?line(T)+rows.map(line).join(''):`<tr><td colspan="13" class="c">이 범위에 예약 입력 기록이 있는 편이 없습니다.</td></tr>`);}
/* ── 여행사 실적 ── */
const agReal=()=>{plnInit();return Object.values(DB.agy).filter(x=>x&&x.id&&!x.del);};
/* 예시 여행사 실적: 실제 실적이 하나도 없고 「예시값 표시」가 켜져 있을 때만(저장하지 않음) */
const AGS=[['한빛투어',.24,.06],['누리여행',.17,.04],['푸른하늘여행사',.11,.08],['트래블링크',.09,.12],['별빛투어',.08,.05],['바다건너투어',.07,.05],['사쿠라트래블코리아',.06,.04],['대륙여행사',.05,.04],['여행가자닷컴',.04,.06],['하늘길콘솔',.03,.03]];   // 예시: 영업 실적 분석과 같은 가상 여행사(실제 회사 이름은 쓰지 않음)
let _ags=null;function agSample(){const key=today().slice(0,7)+'|'+DB.pats.length;if(_ags&&_ags.k===key)return _ags.v;const cnt={};
  for(const p of allPats()){if(!/^[A-Z]{3}$/.test(p.fr||'')||!/^[A-Z]{3}$/.test(p.to||'')||isKR(p.fr)&&isKR(p.to))continue;const k=rkOf(p.fr,p.to);cnt[k]=(cnt[k]||0)+String(p.dow||'').length;}
  const rts=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,8).map(x=>x[0]),out=[],m0=ymAdd(today().slice(0,7),-1);let n=0;
  for(let i=0;i<26;i++){const ym=ymAdd(m0,-i),mo=+ym.slice(5,7),sea=1+(SX_MON[mo]||0)*2.2+(mo===12||mo===1?.08:0),yrs=i/12;
    for(const [ag,sh,tr] of AGS)for(const rk of rts){const h=hash(ag+rk),w=.4+h*1.2;if(h<.18)continue;const pax=Math.round(1800*sh*w*sea*(1-tr*yrs)*(.94+hash(ag+rk+ym)*.12)/rts.length*3);if(pax<5)continue;
      const fr=rk.split('–').some(c=>/^(SYD|YVR|CDG|FCO|BCN|LAX|JFK|SFO)$/.test(c))?690000:rk.split('–').some(c=>/^(SIN|BKK|CGK|SGN|HAN|MNL|CEB|DPS|PQC|CXR|DAD)$/.test(c))?300000:175000;
      out.push({id:'SA'+(n++),ym,ag,cd:'',rt:rk,pax,rev:Math.round(pax*fr*(.85+hash(ag+rk+'f')*.3)/1000)*1000,memo:'',smp:1});}}
  _ags={k:key,v:out};return out;}
const agRecs=()=>{const r=agReal();return r.length||!DB.ui.sample?r:agSample();};
const agIsSmp=()=>!agReal().length&&!!DB.ui.sample;
const agNm=s=>String(s||'').trim().replace(/\s+/g,' ');
function agRange(){const t=today().slice(0,7);if(!SX.ag.t)SX.ag.t=ymAdd(t,-1);if(!SX.ag.f)SX.ag.f=ymAdd(SX.ag.t,-2);if(SX.ag.f>SX.ag.t)[SX.ag.f,SX.ag.t]=[SX.ag.t,SX.ag.f];return [SX.ag.f,SX.ag.t];}
function agAgg(f,t,stn){const m={},T={k:'합계',pax:0,rev:0,rn:0,n:0};const inS=x=>!stn||!x.rt||x.rt.split('–').includes(stn);
  for(const x of agRecs()){if(x.ym<f||x.ym>t||!inS(x))continue;const k=agNm(x.ag),o=m[k]=m[k]||{k,cd:x.cd||'',pax:0,rev:0,rn:0,n:0,lyp:0,pp:0,rts:new Set()};o.pax+=x.pax||0;if(x.rev!=null){o.rev+=x.rev;o.rn+=x.pax||0;}o.n++;if(x.rt)o.rts.add(x.rt);if(x.cd&&!o.cd)o.cd=x.cd;T.pax+=x.pax||0;if(x.rev!=null){T.rev+=x.rev;T.rn+=x.pax||0;}T.n++;}
  const lf=ymAdd(f,-12),lt=ymAdd(t,-12),n=(()=>{let k=0,y=f;while(y<=t&&k<60){k++;y=ymAdd(y,1);}return k;})(),pf=ymAdd(f,-n),pt=ymAdd(f,-1);
  for(const x of agRecs()){if(!inS(x))continue;const o=m[agNm(x.ag)];if(!o)continue;if(x.ym>=lf&&x.ym<=lt)o.lyp+=x.pax||0;if(x.ym>=pf&&x.ym<=pt)o.pp+=x.pax||0;}
  // 블록 · 인센티브(같은 기간 출발 편, 계약처 이름 기준)
  const [a]=ymDays(f),[,b]=ymDays(t),G={};for(const l of sxLegs(a,b,stn,'')){for(const q of grpFor(l)){const k=agNm(q.g.nm);if(!k)continue;const o=G[k]=G[k]||{s:0,nn:0};o.s+=q.s;if(!q.ok)o.nn+=q.s;}}
  for(const k in G)if(!m[k])m[k]={k,cd:'',pax:0,rev:0,rn:0,n:0,lyp:0,pp:0,rts:new Set(),onlyG:1};
  const rows=Object.values(m);rows.forEach(o=>{o.g=G[o.k]||{s:0,nn:0};});return {rows,T,pf,pt,lf,lt};}
function renderAgy(){const [f,t]=agRange(),stn=u().ds.stn,rv=canRev(),A=agAgg(f,t,stn),rows=A.rows.sort((x,y)=>y.pax-x.pax||y.g.s-x.g.s),T=A.T,ed=sxCanEd();
  $('agF').value=f;$('agT').value=t;if(!$('afYm').value)$('afYm').value=t;$('dsState').textContent=`${f} ~ ${t}${stn?' · '+stn+' 노선':''} · 여행사 ${rows.filter(o=>!o.onlyG).length}곳 · 실적 ${T.n}건`+(agIsSmp()?' · 예시 자료(실적을 하나라도 입력하면 사라집니다)':'');
  const top=rows.filter(o=>o.pax>0).slice(0,12),mx=Math.max(1,...top.map(o=>o.pax));
  $('agC').innerHTML=top.length?`<div class="hb">${top.map(o=>`<div class="hbr"><span class="hbl">${esc(o.k)}</span><span class="hbt"><i style="width:${o.pax/mx*100}%"></i></span><span class="hbv">${num(o.pax)}명</span></div>`).join('')}</div>`:'<p class="msg">이 기간에 입력한 여행사 실적이 없습니다. 아래 「실적 입력」이나 「엑셀 붙여넣기」로 월별 발권 실적(BSP · 여행사 정산 자료 등)을 입력하세요.</p>';
  const tot=T.pax||1,line=(o,i)=>{const d=o.lyp?(o.pax/o.lyp-1)*100:null,dp=o.pp?(o.pax/o.pp-1)*100:null,cf=o.g.s?(o.g.s-o.g.nn)/o.g.s*100:null;return `<tr><td class="c">${i+1}</td><td class="l"><b>${esc(o.k)}</b>${o.cd?` <small class="mono">${esc(o.cd)}</small>`:''}</td><td>${num(o.pax)}</td><td>${o.pax?(o.pax/tot*100).toFixed(1)+'%':'–'}</td>${rv?`<td>${o.rn?mil(o.rev):'–'}</td><td>${o.rn?won(o.rev/o.rn):'–'}</td>`:''}<td class="${dp==null?'':dp<0?'neg':'pos'}">${dp==null?'–':sgn(dp)+'%'}</td><td class="${d==null?'':d<0?'neg':'pos'}">${d==null?'–':sgn(d)+'%'}</td><td>${o.g.s?num(o.g.s):'–'}</td><td class="${o.g.nn?'neg':''}">${o.g.nn?num(o.g.nn):'–'}</td><td>${cf==null?'–':Math.round(cf)+'%'}</td><td class="l">${esc([...o.rts].slice(0,4).join(', '))}${o.rts.size>4?' 외':''}</td></tr>`;};
  $('agTbl').innerHTML=`<tr><th>순위</th><th>여행사</th><th>발권 인원</th><th>점유율</th>${rv?'<th>매출(백만원)</th><th>1인 평균(원)</th>':''}<th>직전 같은 기간 대비</th><th>전년 같은 기간 대비</th><th>블록 · 인센(석)</th><th>노네임(석)</th><th>명단 확정률</th><th>노선</th></tr>`
    +(rows.length?`<tr class="tot"><td></td><td class="l">${tL('합계','Total')}</td><td>${num(T.pax)}</td><td>100.0%</td>${rv?`<td>${T.rn?mil(T.rev):'–'}</td><td>${T.rn?won(T.rev/T.rn):'–'}</td>`:''}<td></td><td></td><td>${num(rows.reduce((s,o)=>s+o.g.s,0))}</td><td>${num(rows.reduce((s,o)=>s+o.g.nn,0))}</td><td></td><td></td></tr>`+rows.map(line).join(''):`<tr><td colspan="12" class="c">자료가 없습니다.</td></tr>`);
  $('agMsg2').textContent=`직전 같은 기간: ${A.pf} ~ ${A.pt} · 전년 같은 기간: ${A.lf} ~ ${A.lt}. 블록 · 인센티브는 「블록 · 인센티브 등록」의 계약처 이름이 여행사 이름과 같을 때 합쳐집니다.`;
  const q=SX.ag.q.toUpperCase(),xs=agRecs().filter(x=>x.ym>=f&&x.ym<=t&&(!stn||!x.rt||x.rt.split('–').includes(stn))&&(!q||(x.ag+' '+(x.cd||'')+' '+(x.rt||'')+' '+(x.memo||'')).toUpperCase().includes(q))).sort((a2,b2)=>a2.ym<b2.ym?1:a2.ym>b2.ym?-1:(b2.pax||0)-(a2.pax||0));
  $('agCount').textContent=`${xs.length}건`;
  $('agList').innerHTML=`<tr><th>월</th><th>여행사</th><th>코드</th><th>노선</th><th>발권 인원</th>${rv?'<th>매출(원)</th>':''}<th>메모</th><th>입력자</th><th></th></tr>`+(xs.slice(0,300).map(x=>`<tr${x.id===SX.ag.edit?' class="on"':''}><td class="c mono">${x.ym}</td><td class="l">${esc(x.ag)}</td><td class="c mono">${esc(x.cd||'')}</td><td class="c mono">${esc(x.rt||'전체')}</td><td>${num(x.pax)}</td>${rv?`<td>${x.rev==null?'–':won(x.rev)}</td>`:''}<td class="l">${esc(x.memo||'')}</td><td class="c">${esc(x.by||(x.smp?tL('예시','Sample'):''))}</td><td class="c">${ed&&!x.smp?`<button class="btn sm" data-ae="${x.id}">수정</button> <button class="btn sm danger" data-ad="${x.id}">삭제</button>`:x.smp?'<small class="msg">예시</small>':''}</td></tr>`).join('')||'<tr><td colspan="9" class="c">입력한 실적이 없습니다.</td></tr>');
  $('agForm').hidden=!ed;$('afRevW').hidden=!rv;}
function agForm(x){SX.ag.edit=x?x.id:null;SX.ag.tok=x?recTok('agy',x.id):'';const v=(id,val)=>$(id).value=val==null?'':val;$('afEditing').textContent=i18nMsgL(x?`— ${x.ag} ${x.ym} 수정 중`:'');v('afYm',x?x.ym:SX.ag.t);v('afAg',x?x.ag:'');v('afCd',x?x.cd:'');v('afRt',x?x.rt:'');v('afPax',x?x.pax:'');v('afRev',x?x.rev:'');v('afMemo',x?x.memo:'');}
const agRt=s=>{const p=String(s||'').toUpperCase().match(/[A-Z]{3}/g);return p&&p.length>=2?rkOf(p[0],p[1]):'';};
function agSave(){const m=$('afMsg');if(!sxCanEd())return;const ym=$('afYm').value,ag=agNm($('afAg').value),pax=frNum($('afPax').value),rv=canRev(),rev=rv?frNum($('afRev').value):undefined;
  if(!/^\d{4}-\d{2}$/.test(ym)){m.textContent='월을 선택해 주세요.';return;}if(!ag){m.textContent='여행사 이름을 입력해 주세요.';return;}if(pax==null){m.textContent='발권 인원을 숫자로 입력해 주세요.';return;}
  if(recStale('agy',SX.ag.edit,SX.ag.tok)){m.textContent=recStaleT();return;}
  const old=SX.ag.edit&&DB.agy[SX.ag.edit],id=old?old.id:'A'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),rec={id,ym,ag,cd:$('afCd').value.trim().toUpperCase(),rt:agRt($('afRt').value),pax:Math.round(pax),memo:$('afMemo').value.trim()};
  rec.rev=rv?rev:(old?old.rev:null);planSave('agy',id,rec);dirty();m.textContent=`${ag} ${ym} ${num(pax)}명을 저장했습니다.`;agForm(null);renderAgy();}
const AGH={ym:/^(월|기간|발권월|YM|MONTH)$/,ag:/^(여행사|대리점|AGENCY|AGENT|여행사명)$/,cd:/^(코드|IATA|IATA코드|대리점코드|CODE)$/,rt:/^(노선|구간|ROUTE)$/,pax:/^(인원|발권|발권인원|승객|PAX)$/,rev:/^(매출|금액|판매액|REVENUE|AMOUNT)$/,memo:/^(메모|비고|REMARK)$/};
function agYm(s){s=String(s||'').trim();let m=/^(\d{4})[-./년\s]*(\d{1,2})/.exec(s);if(m)return m[1]+'-'+pad(+m[2]);m=/^(\d{1,2})[-./]\s*(\d{4})$/.exec(s);if(m)return m[2]+'-'+pad(+m[1]);return '';}
function agImport(){const m=$('agImpMsg'),rows=tsvRows($('agTxt').value).filter(r=>r.some(Boolean));if(!rows.length){m.textContent='붙여넣은 내용이 없습니다.';return;}
  const hd=rows[0].map(c=>c.toUpperCase().replace(/[\s·()]/g,'')),mp={};hd.forEach((c,i)=>{for(const k in AGH)if(AGH[k].test(c)&&mp[k]==null)mp[k]=i;});let map=mp;if(mp.ag!=null&&mp.pax!=null)rows.shift();else map={ym:0,ag:1,cd:2,rt:3,pax:4,rev:5,memo:6};
  const rv=canRev();let n=0;const bad=[];rows.forEach((r,i)=>{const g=k=>map[k]==null?'':(r[map[k]]||''),ym=agYm(g('ym')),ag=agNm(g('ag')),pax=frNum(g('pax'));if(!ym||!ag||pax==null){bad.push(i+1);return;}
    const id='A'+Date.now().toString(36)+i.toString(36)+Math.random().toString(36).slice(2,4);planSave('agy',id,{id,ym,ag,cd:g('cd').trim().toUpperCase(),rt:agRt(g('rt')),pax:Math.round(pax),rev:rv?frNum(g('rev')):null,memo:g('memo').trim()});n++;});
  dirty();m.textContent=`${n}건을 등록했습니다.`+(bad.length?` 월 · 여행사 · 인원을 인식하지 못한 줄: ${bad.slice(0,8).join(', ')}번째${bad.length>8?' 외':''}.`:'')+(!rv&&map.rev!=null?' 매출을 볼 수 없는 사용자이므로 매출 열은 등록하지 않았습니다.':'');renderAgy();}
/* ── 노선 수익성 ── */
const cstV=k=>{plnInit();const x=DB.cst[k];return x&&!x.del&&x.v!=null?x.v:null;};
const cstAny=()=>{plnInit();return Object.values(DB.cst).some(x=>x&&!x.del&&x.v!=null);};
const cstSmp=()=>!cstAny()&&!!DB.ui.sample;
/* 예시 비용(실제 비용을 하나도 입력하지 않았을 때만): 블록시간당 운항비 · 편당 공항 · 조업 · 판매비 */
const CST_T={B738:6200000,B38M:5900000,A332:9500000,A333:10000000,A339:10500000,B77W:13000000},CST_R={dom:1900000,reg:6500000,mid:9000000,lh:18000000};
const cstT=ty=>{const v=cstV('T|'+ty);return v!=null?v:cstSmp()?CST_T[ty]||5000000:null;},cstR=(k,l)=>{const v=cstV('R|'+k);return v!=null?v:cstSmp()?CST_R[catOf(l)]:null;};
/* 한 편의 운항 비용(블록시간당 운항비 × 블록시간 + 노선 편당 비용). 둘 다 없으면 null — 노선 수익성 · 경영 지표 · 예산이 같은 값을 씀 */
function legCost(l){const t=l.tail&&l.tail!=='TRAY'&&tailById(l.tail),ty=t?t.type:(l.ty==='NB'?'B738':TYPES[l.ty]?l.ty:null),ct=ty?cstT(ty):null,cr=cstR(rkOf(l.from,l.to),l);return ct==null&&cr==null?null:(ct||0)*blk(l)/60+(cr||0);}
function profRows(L){const m={},T={k:'합계',n:0,bh:0,s:0,b:0,rev:0,cost:0,cn:0,miss:0,smp:0};
  for(const l of L){const k=rkOf(l.from,l.to),o=m[k]=m[k]||{k,n:0,bh:0,s:0,b:0,rev:0,cost:0,cn:0,miss:0,smp:0},s=seatsOf(l),r=salesRec(l),bh=blk(l)/60,cost=legCost(l);
    for(const o2 of [o,T]){o2.n++;o2.bh+=bh;o2.s+=s;if(r&&r.b!=null){o2.b+=r.fl!=null?r.fl:r.b;o2.rev+=(r.rev||0)+(r.anc||0);if(r.smp)o2.smp++;}if(cost==null)o2.miss++;else{o2.cost+=cost;o2.cn++;}}}
  return {rows:Object.values(m),T};}
function profWhy(){if(!rvReady())return '매출 암호 잠금이 켜져 있고 이 PC에서 아직 암호를 입력하지 않았습니다. 「팀 공유 → 매출 암호 잠금」에서 암호를 입력하면 이 탭과 매출 수치가 보입니다.';const A=DB.adm;if(A&&A.on&&!loggedIn())return '사용자 권한이 켜져 있습니다. 「팀 공유」에서 매출 보기 권한이 있는 이름으로 로그인하면 보입니다.';return '관리자가 「팀 공유 → 사용자」에서 이 사용자에게 「매출 보기」 권한을 주면 보입니다.';}
function renderProf(resOnly){const rv=canRev();if(!rv)$('pfNo').textContent='노선 수익성은 매출을 볼 수 있는 사용자만 사용할 수 있습니다. '+profWhy();if(!SX.pfI&&!resOnly){SX.pfI=1;if(['30','60','90','m1','season'].includes($('dsSpan').value)){$('dsSpan').value='p30';u().ds.span='p30';const [a0,b0]=dsRange();$('dsFrom').value=dstr(a0);$('dsTo').value=dstr(b0);}}$('pfBody').hidden=!rv;$('pfNo').hidden=rv;if(!rv){$('dsState').textContent='';return;}
  const D=u().ds,[a,b]=dsRange(),L=sxLegs(a,b,D.stn,D.cat),G=profRows(L),T=G.T,ed=sxCanEd();
  $('dsState').textContent=`출발 ${dstr(a)} ~ ${dstr(b)} · ${T.n.toLocaleString()}편${T.smp?` · 예약 미입력 ${T.smp.toLocaleString()}편은 예시값`:''}${T.miss?` · 비용 미입력 ${T.miss.toLocaleString()}편`:''}${cstSmp()?' · 비용은 예시 기준(아래에 하나라도 입력하면 예시를 사용하지 않음)':''}`;
  const v=o=>{const pp=o.b?o.rev/o.b:null,full=o.cn===o.n&&o.n>0,pl=full?o.rev-o.cost:null,be=full&&pp&&o.s?o.cost/(pp*o.s)*100:null;return {pp,pl,be,lf:o.s?o.b/o.s*100:null,rpf:o.n?o.rev/o.n:null,rps:o.s?o.rev/o.s:null,cpf:o.cn?o.cost/o.cn:null,mg:full&&o.rev?pl/o.rev*100:null,full};};
  const line=o=>{const x=v(o);return `<tr${o===T?' class="tot"':''}><td>${esc(o.k)}</td><td>${num(o.n)}</td><td>${Math.round(o.bh).toLocaleString()}</td><td>${num(o.s)}</td><td>${num(o.b)}</td><td>${pct(x.lf)}</td><td>${mil(o.rev)}</td><td>${won(x.rpf)}</td><td>${won(x.rps)}</td><td>${o.cn?won(x.cpf):'–'}</td><td>${x.full?mil(o.cost):o.cn?'일부 미입력':'미입력'}</td><td class="${x.pl==null?'':x.pl<0?'neg':'pos'}">${x.pl==null?'–':(x.pl<0?'−':'')+mil(Math.abs(x.pl))}</td><td class="${x.mg==null?'':x.mg<0?'neg':'pos'}">${x.mg==null?'–':sgn(x.mg)+'%'}</td><td class="${x.be!=null&&x.lf!=null&&x.lf<x.be?'neg':''}">${pct(x.be)}</td></tr>`;};
  const rows=G.rows.sort((p,q)=>{const a2=v(p).pl,b2=v(q).pl;return (a2==null)-(b2==null)||(a2-b2)||q.rev-p.rev;});
  $('pfTbl').innerHTML=`<tr><th>노선</th><th>편수</th><th>블록시간(h)</th><th>공급석</th><th>예약 · 탑승</th><th>탑승률</th><th>매출(백만원)</th><th>편당 매출(원)</th><th>좌석당 매출(원)</th><th>편당 비용(원)</th><th>비용(백만원)</th><th>손익(백만원)</th><th>손익률</th><th>손익분기 탑승률</th></tr>`+(rows.length?line(T)+rows.map(line).join(''):'<tr><td colspan="14" class="c">이 범위에 편이 없습니다.</td></tr>');
  // 비용 기준 입력(입력 중에는 다시 그리지 않음 — Tab 이동 유지)
  if(resOnly)return;const tys=[...new Set(DB.tails.map(t=>t.type))],rks=[...new Set(L.map(l=>rkOf(l.from,l.to)))].sort();
  $('pfCT').innerHTML=`<tr><th>기종</th><th>블록시간당 운항비(원/BH)</th></tr>`+tys.map(t=>`<tr><td class="c">${esc(TYPES[t].name)}</td><td class="c"><input type="text" inputmode="numeric" class="mono pfin" data-ck="T|${t}" value="${cstV('T|'+t)==null?'':cstV('T|'+t).toLocaleString()}" placeholder="${cstSmp()?'예시 '+(CST_T[t]||5000000).toLocaleString():''}" ${ed?'':'disabled'}></td></tr>`).join('');
  $('pfCR').innerHTML=`<tr><th>노선</th><th>편당 공항 · 지상조업 · 기타(원/편)</th></tr>`+rks.map(k=>`<tr><td class="c mono">${k}</td><td class="c"><input type="text" inputmode="numeric" class="mono pfin" data-ck="R|${k}" value="${cstV('R|'+k)==null?'':cstV('R|'+k).toLocaleString()}" placeholder="${cstSmp()?(()=>{const l=L.find(q=>rkOf(q.from,q.to)===k);return l?'예시 '+CST_R[catOf(l)].toLocaleString():'';})():''}" ${ed?'':'disabled'}></td></tr>`).join('')||'<tr><td colspan="2" class="c">노선이 없습니다.</td></tr>';}
/* ── 주간 · 월간 보고서 ── */
function rpKpi(L){const G=dashAgg(L,()=>'all'),T=G.tot,V=aggV(T);return {T,V};}
function rpTable(head,rows){return `<table class="rpt"><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.map(r=>`<tr${r.cls?` class="${r.cls}"`:''}>${r.c.map((c,i)=>`<td class="${i===0?'l':''}">${c}</td>`).join('')}</tr>`).join('')}</table>`;}
function rpAggRows(L,keyf,lim){const G=dashAgg(L,keyf),rows=G.rows.filter(r=>r.seats).sort((x,y)=>y.seats-x.seats);return {rows:lim?rows.slice(0,lim):rows,tot:G.tot,more:lim&&rows.length>lim?rows.length-lim:0};}
function rpKey(){const R=SX.rp,stn=u().ds.stn||'';return R.k==='W'?'W|'+R.d+'|'+stn:'M|'+R.m+'|'+stn;}
/* ── 경영진용 보고서: 1쪽 한눈 요약(핵심 메시지 · 신호 · 그림) + 부록(지역별 상세) ──
   표기 원칙(IBCS 참고): 올해 = 진한 막대, 전년 = 회색 막대, 목표 = 검은 눈금, 차이 = 초록(좋음)/빨강(나쁨) */
const RGC={};
function rgOf(l){const k=l.from+'|'+l.to;if(RGC[k])return RGC[k];let r;
  if(isKR(l.from)&&isKR(l.to))r='국내';else{const c=isKR(l.from)?l.to:l.from;let cty='';try{cty=mkGeo(c).cty;}catch(e){}r=cty==='KR'?'국내':MKC[cty]?MKC[cty][1]:'기타';}
  return RGC[k]=r;}
const jo=(w,a,b)=>{const c=String(w).charCodeAt(String(w).length-1);return w+(c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28?a:b);};
const rgIdx=r=>{const i=MKREG.indexOf(r);return i<0?99:i;};
function rpS(){const U=u();if(!U.rp||typeof U.rp!=='object')U.rp={};const S=U.rp;if(!S.sc)S.sc='all';if(!Array.isArray(S.reg))S.reg=[];if(!Array.isArray(S.rt))S.rt=[];if(S.apx==null)S.apx=1;return S;}
function rpIn(l){const S=rpS();if(S.sc==='reg'&&S.reg.length)return S.reg.includes(rgOf(l));if(S.sc==='rt'&&S.rt.length)return S.rt.includes(rkOf(l.from,l.to));return true;}
const rpLegs=(a,b,stn)=>sxLegs(a,b,stn,'').filter(rpIn);
function rpScLbl(stn){const S=rpS(),p=stn?stn+' 노선':'';
  if(S.sc==='reg'&&S.reg.length)return (p?p+' · ':'')+S.reg.join(' · ');
  if(S.sc==='rt'&&S.rt.length)return (p?p+' · ':'')+(S.rt.length<=4?S.rt.join(', '):`선택 노선 ${S.rt.length}개 (${S.rt.slice(0,2).join(', ')} 외)`);
  return p||'전체 노선';}
const rpSg=(v,g,b)=>v==null||isNaN(v)?'n':v>=g?'g':v>=b?'w':'b',RPSN={g:'양호',w:'주의',b:'경고',n:''};
const rpTgS=v=>rpSg(v,-2,-8),rpYoS=v=>rpSg(v,0,-10);
const rpLyLf=(r,V)=>r.lyb&&V.lf!=null?V.lf*r.ly/r.lyb:null;   // 전년 같은 시점 예약률(같은 공급석 가정)
function rpCards(T,V,rv,extra,nopu){const c=[
    {l:'예약률',v:pct(V.lf),s:V.tg!=null?`목표 ${Math.round(V.tg)}%`:'목표 미입력',g:rpTgS(V.tgd)},
    {l:'목표 대비',v:V.tgd==null?'–':sgn(V.tgd)+'%p',s:'예약률 차이',g:rpTgS(V.tgd)},
    {l:'전년 대비',v:V.yoy==null?'–':sgn(V.yoy)+'%',s:'예약 인원 기준',g:rpYoS(V.yoy)},
    nopu?{l:'예약 · 남은 좌석',v:num(T.b)+'명',s:'남은 좌석 '+num(Math.max(0,V.left||0))+'석',g:'n'}:{l:'7일 예약 증감',v:T.b?sgn(T.pu)+'명':'–',s:'남은 좌석 '+num(Math.max(0,V.left||0))+'석',g:'n'},
    {l:'운항 · 공급석',v:num(T.n)+'편',s:num(T.seats)+'석',g:'n'}].concat(rv?[{l:'매출(여객+부가)',v:T.rev||T.anc?eok(T.rev+T.anc):'–',s:V.fare==null?'':'평균운임 '+won(V.fare)+'원',g:'n'}]:[]).concat(extra||[]);
  return `<div class="rpcards">${c.map(x=>`<div class="rpc s-${x.g}"><span>${x.l}</span><b>${x.v}</b><i>${x.s}${x.g!=='n'?` <em>${RPSN[x.g]}</em>`:''}</i></div>`).join('')}</div>`;}
/* 출발 주별 그림: 위 = 예약률(올해 · 전년 · 목표), 아래 = 목표 대비 차이 */
function rpWeekSvg(W,ttl){if(!W.length)return '<p class="msg">이 기간에 편이 없습니다.</p>';
  const n=W.length,X0=40,Wd=860,pw=Wd-X0-10,sw=pw/n,bw=Math.min(34,sw*.34),yT=22,yB=152,h=yB-yT,y=v=>yB-Math.max(0,Math.min(100,v))/100*h,t0=dnum(today());
  const P=W.map(r=>{const V=aggV(r);return {k:r.k,V,ly:rpLyLf(r,V)};}),mx=Math.max(5,...P.map(p=>Math.abs(p.V.tgd||0)));
  let s=`<svg class="rpsvg" viewBox="0 0 ${Wd} 244" role="img" aria-label="${esc(ttl)}"><g font-size="10.5" fill="#5d6979">`;
  for(const g of [0,50,100])s+=`<line x1="${X0}" x2="${Wd-10}" y1="${y(g)}" y2="${y(g)}" stroke="${g?'#e8ecf1':'#9aa6b5'}"/><text x="${X0-6}" y="${y(g)+3.5}" text-anchor="end">${g}%</text>`;
  s+=`<rect x="${Wd-232}" y="2" width="10" height="10" fill="#0f2744"/><text x="${Wd-218}" y="11">올해</text><rect x="${Wd-180}" y="2" width="10" height="10" fill="#c3ccd8"/><text x="${Wd-166}" y="11">전년 같은 시점</text><line x1="${Wd-84}" x2="${Wd-70}" y1="7" y2="7" stroke="#17212d" stroke-width="3"/><text x="${Wd-66}" y="11">목표</text>`;
  P.forEach((p,i)=>{const cx=X0+sw*i+sw/2,V=p.V,d0=dnum(p.k.slice(0,10));
    if(p.ly!=null)s+=`<rect x="${cx-bw*.95}" y="${y(p.ly)}" width="${bw}" height="${yB-y(p.ly)}" fill="#c3ccd8"/>`;
    if(V.lf!=null)s+=`<rect x="${cx-bw*.45}" y="${y(V.lf)}" width="${bw}" height="${yB-y(V.lf)}" fill="#0f2744"/><text x="${cx+bw*.05}" y="${y(V.lf)-4}" text-anchor="middle" fill="#17212d" font-weight="700">${Math.round(V.lf)}%</text>`.replace(`y="${y(V.lf)-4}"`,`y="${Math.min(y(V.lf),V.tg!=null?y(V.tg)-2:999)-4}"`);
    if(V.tg!=null)s+=`<line x1="${cx-bw*.7}" x2="${cx+bw*.8}" y1="${y(V.tg)}" y2="${y(V.tg)}" stroke="#17212d" stroke-width="3"/>`;
    s+=`<text x="${cx}" y="${yB+14}" text-anchor="middle">${p.k.slice(5,10).replace('-','/')}</text><text x="${cx}" y="${yB+26}" text-anchor="middle" font-size="9.5">${d0>t0?'D-'+(d0-t0):d0+6>=t0?'이번 주':'지난 주'}</text>`;
    if(V.tgd!=null){const bh=Math.max(1.5,Math.abs(V.tgd)/mx*17),up=V.tgd>=0,c=V.tgd>=-2?'#177a55':V.tgd>=-8?'#c66a00':'#c8281c';
      s+=`<rect x="${cx-bw*.45}" y="${up?214-bh:214}" width="${bw}" height="${bh}" fill="${c}"/><text x="${cx+bw*.05}" y="${up?214-bh-3:214+bh+10}" text-anchor="middle" fill="${c}" font-weight="700">${sgn(V.tgd)}</text>`;}});
  s+=`<line x1="${X0}" x2="${Wd-10}" y1="214" y2="214" stroke="#9aa6b5"/><text x="${X0-6}" y="217.5" text-anchor="end">목표±</text></g></svg>`;
  return s;}
const rpBul=(lf,tg)=>`<span class="rpbul"><i style="width:${Math.max(0,Math.min(100,lf||0))}%"></i>${tg!=null?`<u style="left:${Math.max(0,Math.min(100,tg))}%"></u>`:''}</span>`;
const rpDl=(v,f,u2)=>v==null?'<span class="rpn">–</span>':`<span class="rpd s-${f(v)}">${sgn(v)}${u2}</span>`;
/* 지역별 판매 상황(그림 막대 + 신호) — 화면에서는 줄을 누르면 그 지역만 보기 */
function rpRegTbl(L,rv){const G=dashAgg(L,rgOf),rows=G.rows.filter(r=>r.seats).sort((a,b)=>b.seats-a.seats),tot=G.tot.seats||1;
  if(!rows.length)return {html:'<p class="msg">이 기간에 편이 없습니다.</p>',rows:[]};
  const tr=(r,cls)=>{const V=aggV(r);return `<tr${cls?` class="${cls}"`:` data-rg="${esc(r.k)}" title="누르면 「${esc(r.k)}」만 보기"`}><td class="l">${cls?'<b>합계</b>':esc(r.k)}</td><td>${num(r.n)}</td><td>${num(r.seats)}<small> · ${Math.round(r.seats/tot*100)}%</small></td><td class="bb">${rpBul(V.lf,V.tg)}<b>${pct(V.lf)}</b></td><td>${rpDl(V.tgd,rpTgS,'%p')}</td><td>${rpDl(V.yoy,rpYoS,'%')}</td><td>${r.b?sgn(r.pu):'–'}</td>${rv?`<td>${r.rev||r.anc?eok(r.rev+r.anc):'–'}</td>`:''}</tr>`;};
  return {rows,html:`<table class="rpt rpreg"><tr><th>지역</th><th>편수</th><th>공급석 · 비중</th><th>예약률 (막대 = 올해, 눈금 = 목표)</th><th>목표 대비</th><th>전년 대비</th><th>7일 예약 증감</th>${rv?'<th>매출</th>':''}</tr>${rows.map(r=>tr(r)).join('')}${rows.length>1?tr(G.tot,'tot'):''}</table>`};}
/* 잘 되는 노선 · 주의 노선(각 3개) */
function rpTopBot(L){const G=dashAgg(L,l=>rkOf(l.from,l.to)),rows=G.rows.filter(r=>r.seats&&r.n>=2).map(r=>({r,V:aggV(r)}));if(rows.length<2)return {html:'',best:[],worst:[]};
  const useT=rows.filter(x=>x.V.tgd!=null).length>=rows.length/2,m=x=>useT?(x.V.tgd==null?-999:x.V.tgd):x.V.lf;
  const so=rows.slice().sort((a,b)=>m(b)-m(a)),n=Math.min(3,Math.floor(rows.length/2)),best=so.slice(0,n),worst=so.slice(-n).reverse();
  const li=x=>`<li><b class="mono">${esc(x.r.k)}</b>${rpBul(x.V.lf,x.V.tg)}<span class="mono">${pct(x.V.lf)}</span>${useT?rpDl(x.V.tgd,rpTgS,'%p'):rpDl(x.V.yoy,rpYoS,'%')}</li>`;
  return {best,worst,useT,html:`<div class="rptb"><div><h4>실적 우수 노선 <small>${useT?'목표 대비':'예약률'} 상위</small></h4><ul>${best.map(li).join('')}</ul></div><div><h4>판매 보강 필요 노선 <small>${useT?'목표 대비':'예약률'} 하위</small></h4><ul>${worst.map(li).join('')}</ul></div></div>`};}
function rpAttnBox(at){const t=(n,l,s)=>`<div class="rpat s-${n?s:'g'}"><b>${n}</b><span>${l}</span></div>`,fl=x=>esc(x.fn+' '+x.from+'–'+x.to);
  const L=[...at.low.slice(0,4).map(x=>`<li><b>${fl(x[1])}</b> ${x[1].date.slice(5)} · 예약률 ${Math.round(x[0])}%${x[4]!=null?' (목표 '+Math.round(x[4])+'%)':''} · D-${x[3]}</li>`),...at.nn.slice(0,2).map(x=>`<li><b>${fl(x[1])}</b> ${x[1].date.slice(5)} · 노네임 ${x[2].nn}석 · D-${x[0]}</li>`),...at.ov.slice(0,2).map(x=>`<li><b>${fl(x[1])}</b> ${x[1].date.slice(5)} · 좌석보다 ${x[0]}명 많음</li>`)];
  return `<div class="rpatw">${t(at.low.length,'목표 페이스 미달 편(3주 이내)','b')}${t(at.nn.length,'노네임 명단 마감 임박','w')}${t(at.ov.length,'좌석 초과 예약','w')}</div>${L.length?`<ul class="rpatl">${L.join('')}</ul>`:''}`;}
/* 경쟁사 조사(운임 · 잔여석) 요약 — 「운임 비교 → 주간 운임 조사」 자료 */
function rpCompBox(stn,days){let C=null;try{C=cpSum(stn,days,rpIn);}catch(e){}if(!C||!C.rows.length)return {html:'',msgs:[]};
  return {msgs:C.msgs,html:rpTable(['노선','항공사','조사 편','공급석','남은 좌석','예약률 추정','자사 예약률','최저 운임'],C.rows.slice(0,10).map(o=>({c:[esc(o.rk),esc(o.cr),num(o.n),o.sup?num(o.sup):'–',o.left!=null?num(o.left):'–',o.lf!=null?Math.round(o.lf)+'%':'–',o.own!=null?Math.round(o.own)+'%':'–',o.fare!=null?frFmt(o.fare,o.cur):'–']})))+`<p class="msg">경쟁사 예약률 추정 = (공급석 − 남은 좌석) ÷ 공급석. 공급석은 조사할 때 입력한 값이거나, 입력이 없으면 시장 분석의 「공급석 추정표」(항공사 · 노선의 편당 좌석)를 사용합니다. 남은 좌석은 항공사 사이트에서 판매 가능 좌석을 확인한 값이라 실제보다 적게 보일 수 있습니다.</p>`};}
/* 핵심 메시지(자동) */
function rpMsgs(K,RG,TB,at,W,extra){const M=[],V=K.V;
  if(V.lf!=null)M.push({s:V.tgd!=null?rpTgS(V.tgd):rpYoS(V.yoy),t:`예약률 <b>${pct(V.lf)}</b>`+([V.tgd!=null?`목표 대비 <b>${sgn(V.tgd)}%p</b>`:'',V.yoy!=null?`전년 대비 예약 <b>${sgn(V.yoy)}%</b>`:''].filter(Boolean).join(', ').replace(/^(.+)$/,'($1)'))+(K.T.b&&K.T.pu?`, 최근 7일 예약 ${K.T.pu>=0?'증가':'감소'} <b>${num(Math.abs(K.T.pu))}명</b>`:'')});
  const rg=RG.rows.map(r=>({k:r.k,V:aggV(r),r})).filter(x=>x.V.lf!=null);
  if(rg.length>1){const ut=rg.some(x=>x.V.tgd!=null),m=x=>ut?(x.V.tgd==null?-999:x.V.tgd):x.V.lf,so=rg.slice().sort((a,b)=>m(b)-m(a)),b=so[0],w=so[so.length-1];
    M.push({s:ut?rpTgS(w.V.tgd):'w',t:`지역별 실적: 최고 <b>${esc(b.k)}</b>(${pct(b.V.lf)}${ut&&b.V.tgd!=null?', 목표 대비 '+sgn(b.V.tgd)+'%p':''}), 최저 <b>${esc(w.k)}</b>(${pct(w.V.lf)}${ut&&w.V.tgd!=null?', 목표 대비 '+sgn(w.V.tgd)+'%p':''})`});}
  if(W&&W.length){const t0=dnum(today()),bad=W.map(r=>({k:r.k,V:aggV(r)})).filter(x=>dnum(x.k.slice(0,10))+6>=t0&&x.V.tgd!=null&&x.V.tgd<-8);
    if(bad.length)M.push({s:'b',t:`목표 대비 큰 폭 미달 출발 주: ${bad.slice(0,3).map(x=>`<b>${x.k.slice(5,10).replace('-','/')} 주</b>(${sgn(x.V.tgd)}%p)`).join(', ')}${bad.length>3?' 외 '+(bad.length-3)+'주':''}`});}
  if(TB.worst&&TB.worst.length&&TB.useT&&TB.worst[0].V.tgd!=null&&TB.worst[0].V.tgd<-5)M.push({s:rpTgS(TB.worst[0].V.tgd),t:`판매 보강 필요 노선: <b>${TB.worst.filter(x=>x.V.tgd!=null&&x.V.tgd<-5).map(x=>esc(x.r.k)).join(', ')}</b>`});
  if(at){const n=at.low.length+at.nn.length+at.ov.length;M.push({s:at.low.length?'b':n?'w':'g',t:n?`즉시 확인 필요 편 <b>${n}편</b>(목표 페이스 미달 ${at.low.length} · 노네임 마감 임박 ${at.nn.length} · 좌석 초과 ${at.ov.length})`:'즉시 확인 필요 편 없음'});}
  (extra||[]).forEach(x=>M.push(x));return M.slice(0,6);}
const rpMsgHtml=M=>M.length?`<ul class="rpmsg">${M.map(x=>`<li class="s-${x.s}"><i></i><span>${x.t}</span></li>`).join('')}</ul>`:'';
const rpMsgTxt=M=>M.map(x=>'· '+x.t.replace(/<[^>]+>/g,'')).join('\n');
/* 부록: 노선별 상세(지역별로 묶음) */
function rpRouteByReg(L,aggHead,aggCells){const G=dashAgg(L,l=>rgOf(l)+'\t'+rkOf(l.from,l.to)),by={};G.rows.filter(r=>r.seats).forEach(r=>{const [g,k]=r.k.split('\t');r.k=k;(by[g]=by[g]||[]).push(r);});
  const rows=[{c:aggCells(G.tot,'합계'),cls:'tot'}];Object.keys(by).sort((a,b)=>rgIdx(a)-rgIdx(b)).forEach(g=>{const S=aggNew(g);by[g].forEach(r=>{for(const k in S)if(k!=='k')S[k]+=r[k];});rows.push({c:aggCells(S,'▸ '+esc(g)),cls:'sub'});by[g].sort((a,b)=>b.seats-a.seats).forEach(r=>rows.push({c:aggCells(r,'&nbsp;&nbsp;'+esc(r.k))}));});
  return rpTable(aggHead('지역 · 노선'),rows);}
/* 타사 탑승률: 실측 공급석(공급 동향 월별) + 가져온 공개 실적(항공포털 · 공항)의 탑승객 → 자사 노선의 항공사별 탑승률 */
function rpCompLf(stn){const D=typeof MK!=='undefined'&&MK.d;if(!D||!D.supPax||!D.supPax.size)return null;const ym=Math.max(...D.supPax),own=msupIc(msupOwn()),R={},mine=new Set();
  for(let i=0;i<D.n;i++){if(D.ym[i]!==ym||!D.use[i]||!(D.sm&&D.sm[i])||D.p[i]<0||D.s[i]<=0)continue;const a=D.O[D.o[i]],b=D.D[D.d[i]];if(stn&&a!==stn&&b!==stn)continue;if(!rpIn({from:a,to:b}))continue;const k=a+'-'+b,al=D.A[D.a[i]];if(al===own)mine.add(k);const z=(R[k]=R[k]||{})[al]||(R[k][al]={p:0,s:0,f:0});z.p+=D.p[i];z.s+=D.s[i];z.f+=D.f[i];}
  const rows=[];for(const k of mine){const o=R[k][own];Object.keys(R[k]).forEach(al=>{if(al===own)return;const z=R[k][al];rows.push({k,al,lf:z.p/z.s*100,own:o.p/o.s*100,p:z.p,s:z.s});});}
  return {ym:mkYm(ym),rows:rows.sort((a,b)=>(b.lf-b.own)-(a.lf-a.own))};}
/* 시장 공급(실측) — 공급 동향 자료로 매주 자동: 최근 7일 vs 앞 7일 */
function rpSupBox(stn){const E={html:'',msgs:[],txt:'',ax:''};if(typeof msupWk!=='function'||!canPage('sup'))return E;
  const scope=k=>{const [a,b]=k.split('-');return (!stn||a===stn||b===stn)&&rpIn({from:a,to:b});};
  if(!MK.d&&!MK.busy&&MSUP.idx){try{mkLoad().then(()=>{if($('rpView')&&$('rpView').offsetParent)renderRpt();});}catch(e){}}
  if(!MSUP.idx){if(!MSUP.busy){try{if(!MK.d&&!MK.busy)mkLoad();}catch(e){}msupLoad(false).then(()=>{if($('rpView')&&$('rpView').offsetParent)renderRpt();});}
    E.html=`<h3>시장 공급 — 실측(공급 동향)</h3><p class="msg">${MSUP.err?esc(MSUP.err):'공급 동향 자료를 받는 중…'}</p>`;return E;}
  const W=msupWeekSum(scope);
  if(!W.ok){E.html=`<h3>시장 공급 — 실측(공급 동향)</h3><p class="msg">실측 공급 자료 ${W.n}일째입니다. 최근 7일과 앞 7일을 비교하므로 <b>${esc(W.start||'')}부터</b> 이 칸(시장 · 자사 공급석 증감, 자사 점유, 경쟁사 증편 알림)이 매주 자동으로 채워집니다.</p>`;E.txt=`■ 시장 공급(실측): 자료 ${W.n}일째 — ${W.start}부터 전주 비교`;return E;}
  const mp=msupPct(W.M.c,W.M.p),op=msupPct(W.O.c,W.O.p),sh=W.M.c?W.O.c/W.M.c*100:NaN,shp=W.M.p?W.O.p/W.M.p*100:NaN,A=W.al,pc=v=>isFinite(v)?sgn(v)+'%':'–';
  const card=(l,v,sb,g)=>`<div class="rpc s-${g}"><span>${l}</span><b>${v}</b><i>${sb}</i></div>`;
  E.html=`<h3>시장 공급 — 실측 <small class="msg">최근 7일(${W.cur[0].slice(5)}~${W.cur[6].slice(5)}) vs 앞 7일 · 실제 운항 편 · 기종으로 계산</small></h3><div class="rpcards">${card('시장 공급석/주',num(Math.round(W.M.c)),'앞 7일 대비 '+pc(mp),'n')}${card(`자사(${esc(W.own)}) 공급석/주`,num(Math.round(W.O.c)),'앞 7일 대비 '+pc(op),'n')}${card('자사 공급 점유',isFinite(sh)?sh.toFixed(1)+'%':'–',isFinite(sh)&&isFinite(shp)?'앞 7일 대비 '+(sh-shp>=0?'+':'−')+Math.abs(sh-shp).toFixed(1)+'%p':'',isFinite(sh-shp)?(sh-shp>=0?'g':sh-shp>-1?'w':'b'):'n')}${card('경쟁사 증편 · 신규',A.length+'건','자사 노선 기준',A.length?'w':'g')}</div>${A.length?`<ul class="rpatl">${A.slice(0,4).map(x=>`<li><b>${esc(x.al)} ${esc(x.rk)}</b> ${x.typ} · 주 ${x.wp} → ${x.wc}편 (+${x.d})</li>`).join('')}</ul>`:''}`;
  E.msgs.push({s:A.length?'w':'g',t:`실측 공급(최근 7일): 시장 <b>${pc(mp)}</b>, 자사 <b>${pc(op)}</b>${isFinite(sh)?`, 자사 점유 ${sh.toFixed(1)}%`:''}`+(A.length?`, 자사 노선 경쟁사 증편 · 신규 <b>${A.length}건</b>(${A.slice(0,2).map(x=>esc(x.al+' '+x.rk)+' +'+x.d+'편').join(', ')})`:', 자사 노선 경쟁사 증편 없음')});
  E.txt=`■ 시장 공급(실측, 최근 7일): 시장 ${num(Math.round(W.M.c))}석/주 (${pc(mp)}) · 자사 ${num(Math.round(W.O.c))}석/주 (${pc(op)})${isFinite(sh)?' · 점유 '+sh.toFixed(1)+'%':''} · 경쟁사 증편 · 신규 ${A.length}건`+A.slice(0,5).map(x=>`\n  - ${x.al} ${x.rk} ${x.typ} 주 ${x.wp}→${x.wc}편`).join('');
  if(!DPX.list){dpxLoad().then(()=>{if(DPX.list.length&&$('rpView')&&$('rpView').offsetParent)renderRpt();});}
  let DL=null;if(DPX.list&&DPX.list.length){const imp=DPX.list[0];DL={imp,rows:dpxCalc(imp).filter(r=>scope(r.key))};}
  if(DL&&DL.rows.length){const own=DL.rows.filter(r=>r.own),T=DL.rows.reduce((t,r)=>{t.p+=r.pm;t.s+=r.sl;return t;},{p:0,s:0}),hi=own.filter(r=>isFinite(r.clf)&&isFinite(r.olf)&&r.clf-r.olf>=5);
    E.msgs.push({s:hi.length?'w':'n',t:`노선 · 항공사별 탑승률(${DL.imp.from.slice(5)}~${DL.imp.to.slice(5)}, 항공포털 ÷ 실측 공급석): 전체 <b>${T.s?(T.p/T.s*100).toFixed(1)+'%':'–'}</b>`+(own.length?`, 자사 노선(자사/경쟁사) ${own.slice(0,3).map(r=>`${esc(r.key)} ${isFinite(r.olf)?r.olf.toFixed(0)+'%':'–'}/${isFinite(r.clf)?r.clf.toFixed(0)+'%':'–'}`).join(' · ')}`:'')+(hi.length?` — 경쟁사 합계가 자사 대비 5%p 이상 높은 노선 ${hi.slice(0,2).map(r=>esc(r.key)).join(', ')}`:'')});
    E.txt+=`\n■ 노선별 탑승률(${DL.imp.from}~${DL.imp.to}, 항공포털 일자별): 전체 ${T.s?(T.p/T.s*100).toFixed(1)+'%':'–'}`+own.slice(0,8).map(r=>`\n  - ${r.key} ${isFinite(r.lf)?r.lf.toFixed(1)+'%':'–'}${isFinite(r.olf)?' · 자사 '+r.olf.toFixed(1)+'%':''}${isFinite(r.clf)?' · 타사 합계 '+r.clf.toFixed(1)+'%':''}`).join('');}
  const CL=rpCompLf(stn);if(CL&&CL.rows.length){const hi=CL.rows.filter(x=>x.lf-x.own>=5);E.msgs.push({s:hi.length?'w':'g',t:`타사 탑승률(${CL.ym}, 공개 실적 ÷ 실측 공급석): `+(hi.length?`자사 대비 5%p 이상 높은 노선 ${hi.slice(0,3).map(x=>`<b>${esc(x.k)}</b> ${esc(x.al)} ${x.lf.toFixed(0)}%(자사 ${x.own.toFixed(0)}%)`).join(', ')}`:'자사와 비슷하거나 낮음')});}
  E.ax=`<h3>부록 6. 시장 공급 — 실측(공급 동향)</h3>`+rpTable(['주(시작 ~ 끝)','시장 공급석','자사 공급석','자사 점유'],W.wk.map(w=>({c:[w.k.slice(5)+' ~ '+w.e.slice(5),num(Math.round(w.m)),num(Math.round(w.o)),w.m?(w.o/w.m*100).toFixed(1)+'%':'–']})))+
    rpTable(['자사 노선','자사 공급석(앞→최근)','경쟁사 공급석(앞→최근)','경쟁사 증감'],W.rts.slice(0,15).map(r=>({c:[esc(r.k),num(Math.round(r.op))+' → '+num(Math.round(r.oc)),num(Math.round(r.cp))+' → '+num(Math.round(r.cc)),r.cp?sgn((r.cc/r.cp-1)*100)+'%':r.cc?'신규':'–']})))+
    (A.length?rpTable(['항공사','노선','구분','앞 7일','최근 7일','차이'],A.slice(0,15).map(x=>({c:[esc(x.al+' '+msupAlN(x.al)),esc(x.rk),x.typ,x.wp,x.wc,'+'+x.d]}))):'')+(DL&&DL.rows.length?`<h4>노선 · 항공사별 탑승률(주간) — ${DL.imp.from} ~ ${DL.imp.to} · 항공포털 실적 ÷ 실측 공급석</h4>`+rpTable(['노선','탑승객','공급석(실측)','노선 탑승률','자사 탑승률','경쟁사 합계','항공사별 탑승률'],DL.rows.filter(r=>r.own).concat(DL.rows.filter(r=>!r.own)).slice(0,20).map(r=>({c:[esc(r.key)+(r.own?' (자사)':''),num(r.pax),num(Math.round(r.s)),isFinite(r.lf)?r.lf.toFixed(1)+'%':'–',isFinite(r.olf)?r.olf.toFixed(1)+'%':'–',isFinite(r.clf)?r.clf.toFixed(1)+'%':'–',r.als.filter(x=>isFinite(x.lf)).slice(0,5).map(x=>esc(x.al)+' '+x.lf.toFixed(0)+'%').join(' · ')||'–']}))):`<p class="msg">노선 · 항공사별 탑승률(주간): 「공급 동향 → 항공포털 실적 가져오기」로 지난주 자료를 입력하면 여기에 자동으로 반영됩니다(매주 월요일, 항공포털 한 번에 받기 단추).</p>`)+(CL&&CL.rows.length?`<h4>타사 탑승률 — ${CL.ym}</h4>`+rpTable(['자사 노선','항공사','탑승객','공급석(실측)','탑승률','자사 탑승률','차이'],CL.rows.slice(0,20).map(x=>({c:[esc(x.k),esc(x.al),num(x.p),num(x.s),x.lf.toFixed(1)+'%',x.own.toFixed(1)+'%',(x.lf-x.own>=0?'+':'−')+Math.abs(x.lf-x.own).toFixed(1)+'%p']}))):`<p class="msg">타사 탑승률: 「시장 분석 → 공개 자료 → 공개 자료 가져오기」로 항공포털 · 공항의 월별 여객 실적을 입력하면, 실측 공급석과 합쳐 노선 · 항공사별 탑승률이 여기에 자동으로 반영됩니다.</p>`)+`<p class="msg">공급석은 추정치입니다(인천 = 기번 · 기종 좌석, 다른 공항 = 시장 자료 편당 공급석). 신규 노선(항공사 × 노선) ${W.newR}개 · 중단 ${W.stopR}개. 상세는 「기획 → 공급 동향(최신)」.</p>`;
  return E;}
function rpBuild(){const R=SX.rp,S=rpS(),rv=canRev(),stn=u().ds.stn,td=today(),t0=dnum(td),P1=[],AX=[],txt=[],me=u().me||'';
  const aggCells=(r,first)=>{const v=aggV(r);return [first,num(r.n),num(r.seats),num(r.b),pct(v.lf),v.tg==null?'–':Math.round(v.tg)+'%',v.tgd==null?'–':sgn(v.tgd)+'%p',v.yoy==null?'–':sgn(v.yoy)+'%',r.b?sgn(r.pu):'–'].concat(rv?[mil(r.rev+r.anc)]:[]);};
  const aggHead=f=>[f,'편수','공급석','예약','예약률','목표','목표 대비','전년 대비','7일 예약 증감'].concat(rv?['매출(백만원)']:[]);
  const sc=rpScLbl(stn);let ttl,sub;
  const agTop=(f,t,n)=>{const A=agAgg(f,t,stn),rows=A.rows.filter(o=>o.pax>0).sort((x,y)=>y.pax-x.pax).slice(0,n);if(!rows.length)return '<p class="msg">이 기간에 입력한 여행사 실적이 없습니다.</p>';const tot=A.T.pax||1;
    return rpTable(['여행사','발권 인원','점유율'].concat(rv?['매출(백만원)']:[]).concat(['직전 대비','전년 대비','노네임(석)']),rows.map(o=>({c:[esc(o.k),num(o.pax),(o.pax/tot*100).toFixed(1)+'%'].concat(rv?[o.rn?mil(o.rev):'–']:[]).concat([o.pp?sgn((o.pax/o.pp-1)*100)+'%':'–',o.lyp?sgn((o.pax/o.lyp-1)*100)+'%':'–',o.g.nn?num(o.g.nn):'–'])})));};
  const sec=(a,h)=>a.push(`<section class="rpsec">${h}</section>`);
  if(R.k==='W'){const d=dnum(R.d||td),ws=d-(isoDow(d)-1),L4=rpLegs(d,d+27,stn),L8=rpLegs(ws,ws+55,stn),K=rpKpi(L4),W8=dashAgg(L8,dsKeyFn('week',stn)).rows.sort((x,y)=>x.k<y.k?-1:1),RG=rpRegTbl(L4,rv),TB=rpTopBot(L4),at=dsAttn(L4),CP=rpCompBox(stn,14);
    ttl=`영업 한눈 요약 — ${dstr(ws)} 주`;sub=SDL.lang==='en'?`As of ${dstr(d)} · ${i18nT(sc)||sc} · Departures in the next four weeks (${dstr(d).slice(5)} – ${dstr(d+27).slice(5)})${me?' · '+me:''}`:`기준일 ${dstr(d)} · ${sc} · 향후 4주 출발(${dstr(d).slice(5)} ~ ${dstr(d+27).slice(5)})${me?' · '+me:''}`;
    const SP=rpSupBox(stn),M=rpMsgs(K,RG,TB,at,W8,CP.msgs.concat(SP.msgs));
    sec(P1,`<h3>핵심 메시지</h3>${rpMsgHtml(M)}`);
    sec(P1,rpCards(K.T,K.V,rv));
    if(SP.html)sec(P1,SP.html);
    sec(P1,`<h3>출발 주별 예약률 — 8주</h3>${rpWeekSvg(W8,'출발 주별 예약률')}`);
    sec(P1,`<h3>지역별 판매 현황 — 향후 4주</h3>${RG.html}`);
    if(TB.html)sec(P1,TB.html);
    sec(P1,`<h3>즉시 확인 필요 편</h3>${rpAttnBox(at)}`);
    txt.push(`[${ttl}] ${sub}`,rpMsgTxt(M),`■ 향후 4주: ${num(K.T.n)}편 · 공급석 ${num(K.T.seats)} · 예약 ${num(K.T.b)} · 예약률 ${pct(K.V.lf)}`+(K.V.tgd==null?'':` · 목표 대비 ${sgn(K.V.tgd)}%p`)+(K.V.yoy==null?'':` · 전년 대비 ${sgn(K.V.yoy)}%`));
    RG.rows.forEach(r=>{const V=aggV(r);txt.push(`  - ${r.k}: 예약률 ${pct(V.lf)}`+(V.tgd==null?'':` (목표 ${sgn(V.tgd)}%p)`)+(V.yoy==null?'':` · 전년 ${sgn(V.yoy)}%`));});
    if(SP.txt)txt.push(SP.txt);
    // 부록
    sec(AX,`<h3>부록 1. 노선별 상세 — 향후 4주(지역별)</h3>${rpRouteByReg(L4,aggHead,aggCells)}`);
    sec(AX,`<h3>부록 2. 출발 주별 상세 — 8주</h3>`+rpTable(aggHead('출발 주'),W8.map(r=>({c:aggCells(r,r.k)}))));
    sec(AX,`<h3>부록 3. 우선 확인 편 목록</h3>`+rpTable(['구분','편','출발일','내용'],[...at.low.slice(0,12).map(x=>({c:['목표 페이스 미달(3주 이내)',esc(x[1].fn+' '+x[1].from+'–'+x[1].to),x[1].date,Math.round(x[0])+'%'+(x[4]!=null?' (목표 '+Math.round(x[4])+'%)':'')+' · D-'+x[3]+(x[2].smp?' (예시값)':'')]})),...at.nn.slice(0,8).map(x=>({c:['노네임 마감 임박',esc(x[1].fn+' '+x[1].from+'–'+x[1].to),x[1].date,'노네임 '+x[2].nn+'석 · D-'+x[0]]})),...at.ov.slice(0,6).map(x=>({c:['좌석 초과 예약',esc(x[1].fn+' '+x[1].from+'–'+x[1].to),x[1].date,'+'+x[0]+'명']}))].concat(at.low.length+at.nn.length+at.ov.length?[]:[{c:['해당 없음','','','']}])));
    const lm=ymAdd(td.slice(0,7),-1);sec(AX,`<h3>부록 4. 여행사 실적 — ${lm}</h3>${agTop(lm,lm,10)}`);
    const own=frOwn(),fx=frRecs().filter(x=>x.ck&&dnum(x.ck)>=t0-14&&(!stn||x.fr===stn||x.to===stn)&&rpIn({from:x.fr,to:x.to})),by={};fx.forEach(x=>{const k=x.fr+'–'+x.to+'|'+x.cur,o=by[k]=by[k]||{k:x.fr+'–'+x.to,cur:x.cur,own:null,oth:null,cr:'',n:0};o.n++;if(x.cr===own){if(o.own==null||x.p<o.own)o.own=x.p;}else if(o.oth==null||x.p<o.oth){o.oth=x.p;o.cr=x.cr;}});
    const fr=Object.values(by).sort((a2,b2)=>b2.n-a2.n).slice(0,12);
    sec(AX,`<h3>부록 5. 경쟁사 동향 — 최근 14일 조사</h3>`+(CP.html||'')+(fr.length?rpTable(['노선','자사 최저','타사 최저','차이','기록'],fr.map(o=>({c:[o.k,frFmt(o.own,o.cur),o.oth==null?'–':frFmt(o.oth,o.cur)+' ('+esc(o.cr)+')',o.own!=null&&o.oth!=null?sgn((o.own/o.oth-1)*100)+'%':'–',o.n+'건']}))):CP.html?'':'<p class="msg">최근 14일에 기록한 운임 · 잔여석 조사가 없습니다(「영업 → 운임 비교」).</p>'));
    if(SP.ax)sec(AX,SP.ax);}
  else{const ym=R.m||td.slice(0,7),[a,b]=ymDays(ym),L=rpLegs(a,b,stn),K=rpKpi(L),nx=ymAdd(ym,1),[na,nb]=ymDays(nx),LN=rpLegs(na,nb,stn),RG=rpRegTbl(L,rv),TB=rpTopBot(L),W=dashAgg(L,dsKeyFn('week',stn)).rows.sort((x,y)=>x.k<y.k?-1:1);
    let tp=0,tr=0;for(const key in DB.tgt){const p=key.split('|');if(p[1]!==ym||(stn&&p[0].split('–').indexOf(stn)<0))continue;const pr=p[0].split('–');if(!rpIn({from:pr[0],to:pr[1]}))continue;const t=DB.tgt[key];if(t.pax!=null)tp+=t.pax;if(t.rev!=null)tr+=t.rev;}
    ttl=`월간 영업 보고 — ${ym}`;sub=`${sc}${me?' · 작성 '+me:''} · 작성일 ${td}`;
    const KN=rpKpi(LN),PN=paceCurve(LN),tdd=Math.max(0,na-t0);let i0=PXS.findIndex(x=>x<=tdd);if(i0<0)i0=PXS.length-1;
    const ex=[];if(tp)ex.push({s:rpSg(K.T.b/tp*100-100,0,-10),t:`목표 승객 대비 <b>${Math.round(K.T.b/tp*100)}%</b> 달성(${num(K.T.b)} / ${num(tp)}명)`});
    if(KN.V.lf!=null)ex.push({s:KN.V.yoy!=null?rpYoS(KN.V.yoy):'n',t:`익월(${nx}) 현재 예약률 <b>${pct(KN.V.lf)}</b>`+([KN.V.yoy!=null?`전년 대비 <b>${sgn(KN.V.yoy)}%</b>`:'',PN.ly[i0]!=null?`전년 동시점 ${Math.round(PN.ly[i0])}%`:''].filter(Boolean).join(', ').replace(/^(.+)$/,'($1)'))});
    const M=rpMsgs(K,RG,TB,null,null,ex);
    sec(P1,`<h3>핵심 메시지</h3>${rpMsgHtml(M)}`);
    sec(P1,rpCards(K.T,K.V,rv,[{l:'탑승률(실적 입력 편)',v:K.V.flf==null?'–':Math.round(K.V.flf)+'%',s:'',g:'n'},{l:'목표 승객 달성',v:tp?Math.round(K.T.b/tp*100)+'%':'–',s:tp?num(tp)+'명 기준':'목표 미입력',g:tp?rpSg(K.T.b/tp*100-100,0,-10):'n'}].concat(rv&&tr?[{l:'목표 매출 달성',v:Math.round((K.T.rev+K.T.anc)/tr*100)+'%',s:'',g:rpSg((K.T.rev+K.T.anc)/tr*100-100,0,-10)}]:[]),b<t0));
    sec(P1,`<h3>출발 주별 예약률 — ${ym}</h3>${rpWeekSvg(W,'출발 주별 예약률')}`);
    sec(P1,`<h3>지역별 실적 — ${ym}</h3>${RG.html}`);
    if(TB.html)sec(P1,TB.html);
    sec(P1,`<h3>익월 전망 — ${nx}</h3>${rpCards(KN.T,KN.V,rv)}`);
    txt.push(`[${ttl}] ${sub}`,rpMsgTxt(M),`■ ${ym}: ${num(K.T.n)}편 · 공급석 ${num(K.T.seats)} · 예약 ${num(K.T.b)} · 예약률 ${pct(K.V.lf)}`+(K.V.tgd==null?'':` · 목표 대비 ${sgn(K.V.tgd)}%p`)+(K.V.yoy==null?'':` · 전년 대비 ${sgn(K.V.yoy)}%`));
    RG.rows.forEach(r=>{const V=aggV(r);txt.push(`  - ${r.k}: 예약률 ${pct(V.lf)}`+(V.tgd==null?'':` (목표 ${sgn(V.tgd)}%p)`)+(V.yoy==null?'':` · 전년 ${sgn(V.yoy)}%`));});
    sec(AX,`<h3>부록 1. 노선별 실적 (지역별)</h3>${rpRouteByReg(L,aggHead,aggCells)}`);
    if(rv){const P=profRows(L),T=P.T,full=T.cn===T.n&&T.n>0;sec(AX,`<h3>부록 2. 노선 수익성</h3>`+(T.cn?rpTable(['노선','편수','매출(백만원)','비용(백만원)','손익(백만원)','손익분기 탑승률','탑승률'],[T].concat(P.rows.sort((x,y)=>y.rev-x.rev).slice(0,15)).map(o=>{const ok=o.cn===o.n,pp=o.b?o.rev/o.b:null,pl=ok?o.rev-o.cost:null;return {cls:o===T?'tot':'',c:[esc(o.k),num(o.n),mil(o.rev),ok?mil(o.cost):'일부 미입력',pl==null?'–':(pl<0?'−':'')+mil(Math.abs(pl)),ok&&pp&&o.s?pct(o.cost/(pp*o.s)*100):'–',pct(o.s?o.b/o.s*100:null)]};})):'<p class="msg">비용 기준을 입력하지 않았습니다(「영업 대시보드 → 노선 수익성」).</p>'));if(full)txt.push(`■ 손익: ${(T.rev-T.cost<0?'−':'')+mil(Math.abs(T.rev-T.cost))}백만원`);}
    sec(AX,`<h3>부록 ${rv?3:2}. 여행사 실적 — ${ym}</h3>${agTop(ym,ym,10)}`);
    const CP=rpCompBox(stn,45);if(CP.html)sec(AX,`<h3>부록 ${rv?4:3}. 경쟁사 공급석 · 예약률 조사</h3>${CP.html}`);}
  const memo=(DB.rpm&&DB.rpm[rpKey()]&&DB.rpm[rpKey()].t)||'';
  if(memo||R.k==='M')sec(P1,`<h3>담당자 의견</h3><div class="rpmemo">${memo?esc(memo).replace(/\n/g,'<br>'):'<span class="msg rpph">(아래 「담당자 의견」 칸에 입력하면 여기에 표시됩니다)</span>'}</div>`);if(memo)txt.push('■ 의견: '+memo.replace(/\n+/g,' / '));
  const smp=sxLegs(t0,t0,stn,'').length&&DB.ui.sample,foot=`<p class="rpfoot">Liberaura · 업무 참고용 보고서입니다. 예약 · 매출 수치는 입력된 자료 기준이며${smp?' 미입력 편은 예시값이 포함될 수 있습니다':''}. 신호: <span class="rpd s-g">양호</span> 목표 −2%p 이내(전년 대비 0% 이상) · <span class="rpd s-w">주의</span> −8%p 이내(−10% 이내) · <span class="rpd s-b">경고</span> 그보다 낮음. © ac-note.com</p>`;
  return {html:`<div class="rphead"><h2>${esc(ttl)}</h2><p>${esc(sub)}</p></div>${P1.join('')}${S.apx&&AX.length?`<div class="rpapx"><div class="rphead rpsm"><h2>부록 — 상세 자료</h2><p>${esc(ttl)} · ${esc(sc)}</p></div>${AX.join('')}</div>`:''}${foot}`,txt:txt.join('\n'),ttl};}
/* 범위 선택(전체 · 지역 · 노선 체크) */
function rpPickDraw(){const S=rpS(),box=$('rpPick');$('rpSc').value=S.sc;$('rpApx').checked=!!S.apx;if(S.sc==='all'){box.hidden=true;box.innerHTML='';return;}box.hidden=false;
  const td=dnum(today()),stn=u().ds.stn,L=sxLegs(td-31,td+90,stn,''),reg={},rts={};L.forEach(l=>{const g=rgOf(l),k=rkOf(l.from,l.to);reg[g]=(reg[g]||0)+1;(rts[g]=rts[g]||{})[k]=(rts[g][k]||0)+1;});
  const gs=Object.keys(reg).sort((a,b)=>rgIdx(a)-rgIdx(b)),ck=(on,attr,lb,n)=>`<label class="rpck${on?' on':''}"><input type="checkbox" ${attr}${on?' checked':''}>${lb}${n!=null?` <small>${n}</small>`:''}</label>`;
  const tools=`<span class="rppt"><button class="btn sm" data-rpall="1">모두 선택</button><button class="btn sm" data-rpall="0">모두 해제</button></span>`;
  if(S.sc==='reg')box.innerHTML=`<div class="rpph2">보고서에 넣을 지역 ${tools}</div><div class="rpcks">${gs.map(g=>ck(S.reg.includes(g),`data-rpreg="${esc(g)}"`,esc(g),reg[g]+'편')).join('')}</div><div class="msg">아무것도 선택하지 않으면 전체로 작성합니다. 지역은 한국 밖 공항이 있는 나라로 나눕니다(양쪽 모두 한국이면 「국내」).</div>`;
  else box.innerHTML=`<div class="rpph2">보고서에 넣을 노선 ${tools}</div>${gs.map(g=>{const ks=Object.keys(rts[g]).sort(),all=ks.every(k=>S.rt.includes(k));return `<div class="rpgrp">${ck(all,`data-rpgall="${esc(g)}"`,'<b>'+esc(g)+'</b>',null)}${ks.map(k=>ck(S.rt.includes(k),`data-rprt="${esc(k)}"`,`<span class="mono">${esc(k)}</span>`,null)).join('')}</div>`;}).join('')}<div class="msg">아무것도 선택하지 않으면 전체로 작성합니다. 지역 이름을 체크하면 그 지역 노선을 한 번에 추가하거나 제외합니다.</div>`;}
function rpPickWire(){
  $('rpSc').addEventListener('change',()=>{rpS().sc=$('rpSc').value;dirty();rpPickDraw();renderRpt();});
  $('rpApx').addEventListener('change',()=>{rpS().apx=$('rpApx').checked?1:0;dirty();renderRpt();});
  $('rpPick').addEventListener('change',e=>{const i=e.target,S=rpS();if(i.dataset.rpreg!=null){const g=i.dataset.rpreg;S.reg=S.reg.filter(x=>x!==g);if(i.checked)S.reg.push(g);}
    else if(i.dataset.rprt!=null){const k=i.dataset.rprt;S.rt=S.rt.filter(x=>x!==k);if(i.checked)S.rt.push(k);}
    else if(i.dataset.rpgall!=null){const ks=[...$('rpPick').querySelectorAll('input[data-rprt]')].filter(x=>x.closest('.rpgrp')===i.closest('.rpgrp')).map(x=>x.dataset.rprt);S.rt=S.rt.filter(x=>!ks.includes(x));if(i.checked)S.rt.push(...ks);}
    dirty();rpPickDraw();renderRpt();});
  $('rpPick').addEventListener('click',e=>{const b=e.target.closest('button[data-rpall]');if(!b)return;const S=rpS(),on=b.dataset.rpall==='1';
    if(S.sc==='reg')S.reg=on?[...$('rpPick').querySelectorAll('input[data-rpreg]')].map(x=>x.dataset.rpreg):[];else S.rt=on?[...$('rpPick').querySelectorAll('input[data-rprt]')].map(x=>x.dataset.rprt):[];dirty();rpPickDraw();renderRpt();});
  $('rpView').addEventListener('click',e=>{const t=e.target.closest('tr[data-rg]');if(!t)return;const S=rpS();S.sc='reg';S.reg=[t.dataset.rg];dirty();rpPickDraw();renderRpt();noticeMsg(`「${t.dataset.rg}」 지역만 보기로 변경했습니다. 위 「범위」에서 되돌릴 수 있습니다.`);});}
function renderRpt(){const R=SX.rp,td=today();if(!R.d)R.d=td;if(!R.m)R.m=ymAdd(td.slice(0,7),-1);$('rpK').value=R.k;$('rpD').value=R.d;$('rpM').value=R.m;$('rpDW').hidden=R.k!=='W';$('rpMW').hidden=R.k!=='M';rpPickDraw();
  const B=rpBuild();$('rpView').innerHTML=B.html;$('dsState').textContent=B.ttl+(u().ds.stn?' · '+u().ds.stn:'');const mm=(DB.rpm&&DB.rpm[rpKey()])||{};if(document.activeElement!==$('rpMemo'))$('rpMemo').value=mm.t||'';$('rpMemo').disabled=!sxCanEd();$('rpMemoBy').textContent=i18nMsgL(mm.by?`마지막 저장: ${mm.by}`:'');}
function rpPrint(){document.body.classList.add('rpron');const st=document.createElement('style');st.id='rpPage';st.textContent='@page{size:A4 portrait;margin:12mm}';document.head.appendChild(st);const done=()=>{document.body.classList.remove('rpron');st.remove();window.removeEventListener('afterprint',done);};window.addEventListener('afterprint',done);setTimeout(()=>{try{window.print();}catch(e){}setTimeout(done,1500);},60);}
/* ── 탭 연결 ── */
const SXV=['pace','agy','prof','rpt'];
function sxRender(v){if(v==='fc')renderFc();else if(v==='ns')renderNs();else if(v==='pace')renderPace();else if(v==='agy')renderAgy();else if(v==='prof')renderProf();else if(v==='rpt')renderRpt();}
function salesInit(){
  try{window.__tw.x={rpBuild,svCfg,svWeek,frOwn,ymAdd,lvNorm:(...a)=>lvNorm(...a),lvMatch:(...a)=>lvMatch(...a),LV:()=>LV,lvRefresh:(...a)=>lvRefresh(...a)};}catch(e){}   // 점검용
  $('pcGrp').addEventListener('change',()=>{SX.pv=$('pcGrp').value;renderPace();});$('pcRt').addEventListener('change',()=>{SX.rt=$('pcRt').value;renderPace();});$('pcYm').addEventListener('change',()=>{SX.ym=$('pcYm').value;renderPace();});
  ['agF','agT'].forEach(id=>$(id).addEventListener('change',()=>{SX.ag.f=$('agF').value;SX.ag.t=$('agT').value;renderAgy();}));
  $('agQ').addEventListener('input',e=>{SX.ag.q=e.target.value.trim();renderAgy();});
  $('afSave').addEventListener('click',agSave);$('afNew').addEventListener('click',()=>{agForm(null);$('afMsg').textContent='';renderAgy();});
  $('agPaste').addEventListener('click',()=>{$('agImpBox').hidden=!$('agImpBox').hidden;});$('agImp').addEventListener('click',agImport);
  $('agTpl').addEventListener('click',async()=>{const lm=ymAdd(today().slice(0,7),-1),ok=await clip(`월\t여행사\t코드\t노선\t발권 인원\t매출\t메모\n${lm}\t한빛투어\t17300011\tICN-NRT\t420\t96600000\t\n${lm}\t누리여행\t\tICN-FUK\t185\t31450000\t`);$('agImpMsg').textContent=ok===false?'이 화면에서는 복사 기능을 사용할 수 없습니다.':'빈 양식(제목 행 + 예시 두 줄)을 복사했습니다. 엑셀에 붙여넣어 작성한 뒤 표 전체를 복사해 붙여넣으세요. 노선을 비우면 「전체」로 등록됩니다.';});
  $('dsAgy').addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.ae){agForm(DB.agy[t.dataset.ae]);renderAgy();$('agForm').scrollIntoView({block:'nearest'});}
    else if(t.dataset.ad){const x=DB.agy[t.dataset.ad];if(x&&await ask(`${x.ym} ${x.ag} ${num(x.pax)}명 실적을 삭제합니다. 정말 삭제하시겠습니까?`)){planSave('agy',x.id,Object.assign({},x,{del:1}));dirty();renderAgy();}}});
  $('dsProf').addEventListener('change',e=>{const i=e.target.closest('.pfin');if(!i||!sxCanEd()||!canRev())return;const k=i.dataset.ck,v=frNum(i.value);const wasSmp=cstSmp();planSave('cst',k,{id:k,v:v==null?null:Math.round(v)});dirty();i.value=v==null?'':Math.round(v).toLocaleString();renderProf(!(wasSmp!==cstSmp()));});
  $('rpK').addEventListener('change',()=>{SX.rp.k=$('rpK').value;renderRpt();});$('rpD').addEventListener('change',()=>{SX.rp.d=$('rpD').value;renderRpt();});$('rpM').addEventListener('change',()=>{SX.rp.m=$('rpM').value;renderRpt();});
  let rmT=null;$('rpMemo').addEventListener('input',()=>{clearTimeout(rmT);rmT=setTimeout(()=>{if(!sxCanEd())return;const k=rpKey(),t=$('rpMemo').value;planSave('rpm',k,{id:k,t});dirty();renderRpt();},700);});
  rpPickWire();
  $('rpPrint').addEventListener('click',()=>{renderRpt();rpPrint();});
  $('rpCopy').addEventListener('click',async()=>{const B=rpBuild(),ok=await clip(B.txt);$('rpMsg').textContent=ok===false?'이 화면에서는 복사 기능을 사용할 수 없습니다.':'메일용 요약을 복사했습니다. 메일 본문에 붙여넣으세요.';});
}
