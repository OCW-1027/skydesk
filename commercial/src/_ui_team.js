/* ── 영업 대시보드 ── */
const ds={legs:[],rows:[],tot:null,sort:null,dir:-1,cols:[]};
const eok=v=>{const x=v/1e8;return (x>=100?Math.round(x).toLocaleString():x.toFixed(1))+'억';},pct=v=>v==null?'–':Math.round(v)+'%',num=v=>v==null?'–':Math.round(v).toLocaleString(),mil=v=>v?(v/1e6).toLocaleString(undefined,{minimumFractionDigits:1,maximumFractionDigits:1}):'–';
function dsRange(){const D=u().ds,td=today(),t=dnum(td),sp=D.span;let a,b;
  if(sp==='m0'||sp==='m1'){const y=+td.slice(0,4),m=+td.slice(5,7)-1+(sp==='m1'?1:0);a=Math.round(Date.UTC(y,m,1)/864e5);b=Math.round(Date.UTC(y,m+1,0)/864e5);}
  else if(sp==='p30'){a=t-30;b=t-1;}
  else if(sp==='season'){const s=DB.seasons.find(x=>td>=x.from&&td<=x.to)||DB.seasons[0];a=dnum(s.from);b=dnum(s.to);}
  else if(sp===''){a=dnum(D.from||td);b=dnum(D.to||D.from||td);if(b<a)b=a;}
  else{a=t;b=t+ +sp-1;}
  return [a,b];}
const stnNm=c=>c+(DB.stn[c]?' '+DB.stn[c].n:'');
function dsKeyFn(g,st){if(st===undefined)st=$('dsStn').value;
  return {route:l=>rkOf(l.from,l.to),stn:l=>st?stnNm(l.from===st?l.to:l.from):isKR(l.from)&&!isKR(l.to)?stnNm(l.to):isKR(l.to)&&!isKR(l.from)?stnNm(l.from):rkOf(l.from,l.to),
    fn:l=>l.fn+' '+l.from+'–'+l.to,type:l=>{const t=l.tail&&tailById(l.tail);return t?TYPES[t.type].name:(PTY[l.ty]||l.ty);},
    dow:l=>{const w=isoDow(dnum(l.date));return w+' '+DOWK[w]+'요일';},week:l=>{const d=dnum(l.date);return dstr(d-(isoDow(d)-1))+' 주';},month:l=>l.date.slice(0,7),day:l=>l.date,kind:l=>KIND[l.kind||'S']}[g];}
function tipShow(e,html){const t=$('dsTip');t.innerHTML=html;t.hidden=false;const w=t.offsetWidth,h=t.offsetHeight;t.style.left=Math.max(6,Math.min(window.innerWidth-w-6,e.clientX+14))+'px';t.style.top=Math.max(6,Math.min(window.innerHeight-h-6,e.clientY+14))+'px';}
const tipHide=()=>{$('dsTip').hidden=true;};
const tipOf=(ttl,a)=>{const v=aggV(a);return `<b>${esc(ttl)}</b><table><tr><td>예약률</td><td>${pct(v.lf)}</td></tr><tr><td>예약 / 공급석</td><td>${num(a.b)} / ${num(a.seats)}</td></tr><tr><td>목표</td><td>${v.tg==null?'–':Math.round(v.tg)+'%'+(v.tgd==null?'':' ('+sgn(v.tgd)+'%p)')}</td></tr><tr><td>전년 대비</td><td>${v.yoy==null?'–':sgn(v.yoy)+'%'}</td></tr><tr><td>7일 예약 증감</td><td>${a.b?sgn(a.pu)+'명':'–'}</td></tr><tr><td>편수</td><td>${a.n}</td></tr></table>`;};
/* 세로 막대(시간 흐름): 한 색, 목표는 짧은 가로선 */
function colChart(el,items,hh){
  if(!items.length){el.innerHTML='<p class="msg">이 기간에 해당하는 편이 없습니다.</p>';return;}
  const W=Math.max(240,el.clientWidth),Hh=hh||230,ml=36,mr=6,mt=10,mb=24,pw=W-ml-mr,ph=Hh-mt-mb,mx=Math.max(100,...items.map(i=>Math.max(i.v||0,i.tg||0))),ym=Math.ceil(mx/25)*25,y=v=>mt+ph-v/ym*ph,bw=pw/items.length,w=Math.max(2,Math.min(28,bw-2)),every=Math.ceil(items.length/Math.max(4,Math.floor(pw/58)));
  let g='';for(let v=0;v<=ym;v+=25)g+=`<line x1="${ml}" x2="${W-mr}" y1="${y(v)}" y2="${y(v)}" class="gr${v===0?' ax':''}"/><text x="${ml-6}" y="${y(v)+4}" class="yl">${v}%</text>`;
  let b='',t='',x='',hit='';items.forEach((it,i)=>{const cx=ml+bw*i+bw/2,x0=cx-w/2;
    if(it.v!=null){const yy=y(it.v),r=Math.min(4,w/2,Math.max(0,y(0)-yy));b+=`<path class="bar1" d="M${x0},${y(0)}V${yy+r}q0,${-r} ${r},${-r}h${w-2*r}q${r},0 ${r},${r}V${y(0)}z"/>`;}
    if(it.tg!=null)t+=`<line class="tgt" x1="${x0-1.5}" x2="${x0+w+1.5}" y1="${y(it.tg)}" y2="${y(it.tg)}"/>`;
    if(i%every===0)x+=`<text x="${cx}" y="${Hh-7}" class="xl">${esc(it.label)}</text>`;
    hit+=`<rect class="hit" data-i="${i}" x="${ml+bw*i}" y="${mt}" width="${bw}" height="${ph}"/>`;});
  el.innerHTML=`<svg width="${W}" height="${Hh}" role="img" aria-label="출발 시기별 예약률 막대 그래프">${g}${b}${t}${x}${hit}</svg>`;
  el.querySelectorAll('.hit').forEach(r=>{r.addEventListener('mousemove',e=>tipShow(e,items[+r.dataset.i].tip));r.addEventListener('mouseleave',tipHide);});
}
/* 가로 막대(묶음 비교) */
function rowChart(el,items){
  if(!items.length){el.innerHTML='<p class="msg">자료가 없습니다.</p>';return;}
  const mx=Math.max(100,...items.map(i=>Math.max(i.v||0,i.tg||0)));
  el.innerHTML=`<div class="hb">${items.map((it,i)=>`<div class="hbr" data-i="${i}"><span class="hbl">${esc(it.label)}</span><span class="hbt"><i style="width:${(it.v||0)/mx*100}%"></i>${it.tg!=null?`<em style="left:${it.tg/mx*100}%"></em>`:''}</span><span class="hbv">${pct(it.v)}</span></div>`).join('')}</div>`;
  el.querySelectorAll('.hbr').forEach(r=>{r.addEventListener('mousemove',e=>tipShow(e,items[+r.dataset.i].tip));r.addEventListener('mouseleave',tipHide);});
}
/* 꺾은선(기준일별 예약 추이) */
function lineChart(el,cv,hh){
  const P=cv.pts;if(P.length<2||!cv.seats){el.innerHTML=`<p class="msg">같은 편을 서로 다른 날짜에 두 번 이상 입력하면 그래프가 표시됩니다. 현재 이 범위에는 기준일 ${P.length}개의 기록이 있습니다.<br>매주 같은 요일에 예약을 갱신하면 예약 증가 추이가 여기에 누적됩니다.</p>`;return;}
  const W=Math.max(240,el.clientWidth),Hh=hh||230,ml=36,mr=46,mt=10,mb=24,pw=W-ml-mr,ph=Hh-mt-mb,d0=dnum(P[0].d),d1=dnum(P[P.length-1].d),pts=P.map(p=>({d:p.d,v:p.b/cv.seats*100,b:p.b})),mx=Math.max(100,...pts.map(p=>p.v)),ym=Math.ceil(mx/25)*25,X=d=>ml+(dnum(d)-d0)/Math.max(1,d1-d0)*pw,Y=v=>mt+ph-v/ym*ph;
  let g='';for(let v=0;v<=ym;v+=25)g+=`<line x1="${ml}" x2="${W-mr}" y1="${Y(v)}" y2="${Y(v)}" class="gr${v===0?' ax':''}"/><text x="${ml-6}" y="${Y(v)+4}" class="yl">${v}%</text>`;
  const last=pts[pts.length-1],path=pts.map((p,i)=>(i?'L':'M')+X(p.d).toFixed(1)+','+Y(p.v).toFixed(1)).join('');
  el.innerHTML=`<svg width="${W}" height="${Hh}" role="img" aria-label="기준일별 예약률 꺾은선 그래프">${g}<path class="ln" d="${path}"/>${pts.length<=40?pts.map(p=>`<circle class="dot" cx="${X(p.d)}" cy="${Y(p.v)}" r="4"/>`).join(''):''}<text class="dl" x="${X(last.d)+8}" y="${Y(last.v)+4}">${Math.round(last.v)}%</text><text x="${ml}" y="${Hh-7}" class="xl" style="text-anchor:start">${P[0].d.slice(5)}</text><text x="${W-mr}" y="${Hh-7}" class="xl" style="text-anchor:end">${last.d.slice(5)}</text><line class="cross" id="dsCross" y1="${mt}" y2="${mt+ph}" hidden/><rect class="hit nohl" x="${ml}" y="${mt}" width="${pw}" height="${ph}"/></svg>`;
  const hit=el.querySelector('.hit'),cr=el.querySelector('#dsCross');
  hit.addEventListener('mousemove',e=>{const bx=el.querySelector('svg').getBoundingClientRect(),mxp=e.clientX-bx.left;let bi=0,bd=1e9;pts.forEach((p,i)=>{const d=Math.abs(X(p.d)-mxp);if(d<bd){bd=d;bi=i;}});const p=pts[bi],pv=bi?pts[bi-1]:null;cr.removeAttribute('hidden');cr.setAttribute('x1',X(p.d));cr.setAttribute('x2',X(p.d));
    tipShow(e,`<b>기준일 ${p.d}</b><table><tr><td>예약률</td><td>${Math.round(p.v)}%</td></tr><tr><td>예약</td><td>${num(p.b)}명</td></tr>${pv?`<tr><td>앞 기준일보다</td><td>${sgn(p.b-pv.b)}명</td></tr>`:''}</table>`);});
  hit.addEventListener('mouseleave',()=>{cr.setAttribute('hidden','');tipHide();});
}
function recentHTML(n){const xs=[];for(const k in DB.sales){const h=DB.sales[k];for(const sn in h){const r=h[sn];if(r.u)xs.push([r.u,r.by,0,k,sn,r]);}}
  for(const id in DB.grp){const g=DB.grp[id];if(g.u)xs.push([g.u,g.by,1,id,'',g]);}for(const k in DB.tgt){const t=DB.tgt[k];if(t.u)xs.push([t.u,t.by,2,k,'',t]);}
  xs.sort((a,b)=>b[0]-a[0]);if(!xs.length)return '<p class="msg">아직 입력 기록이 없습니다.</p>';const rv=canRev();
  return '<table><tr><th>입력 일시</th><th>입력자</th><th>대상</th><th>내용</th></tr>'+xs.slice(0,n).map(x=>{const d=new Date(x[0]),r=x[5];let what,val;
    if(x[2]===0){const p=x[3].split('|');what=`${p[0]} ${p[2]} 출발 ${p[1]}`;val=[r.b!=null?'예약 '+r.b:'',r.fl!=null?'탑승 '+r.fl:'',r.tg!=null?'목표 '+r.tg+'%':'',rv&&r.fr!=null?'운임 '+won(r.fr):'',rv&&r.rev!=null?'매출 '+won(r.rev):'',r.tk!=null?'발권 '+r.tk:'',r.g!=null?'단체 '+r.g:''].filter(Boolean).join(' · ')+` (기준일 ${x[4]})`;}
    else if(x[2]===1){what=`${GTY[r.ty]} ${r.fn} ${r.fr}–${r.to||''}`;val=r.del?`「${r.nm}」 삭제`:`「${r.nm}」 ${r.s}석 · ${r.ok?'명단 OK':'노네임'} · ${r.f===r.t?r.f:r.f+'~'+r.t}`;}
    else{const p=x[3].split('|');what=`월 목표 ${p[0]} ${p[1]}`;val=[r.lf!=null?'예약률 '+r.lf+'%':'',r.pax!=null?'승객 '+num(r.pax):'',rv&&r.rev!=null?'매출 '+mil(r.rev)+'백만':''].filter(Boolean).join(' · ');}
    return `<tr><td class="c mono">${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}</td><td class="c">${esc(x[1]||'이름 없음')}</td><td class="c mono">${esc(what)}</td><td class="l">${esc(val)}</td></tr>`;}).join('')+'</table>';}
function gotoLeg(id){const p=id.split('|');u().start=p[1];$('dDate').value=p[1];sel={kind:'leg',id};dirty();go('chart');setTimeout(()=>reveal(id),80);}
function dsLegs(D){const [a,b]=dsRange(),fa=dstr(a),fb=dstr(b);
  return {a,b,fa,fb,days:b-a+1,L:genLegs((a-1)*1440,(b+2)*1440).filter(l=>l.date>=fa&&l.date<=fb&&!l.cnl&&(!D.stn||l.from===D.stn||l.to===D.stn)&&(!D.cat||(D.cat==='dom'?isDom(l):D.cat==='int'?!isDom(l):D.cat==='sch'?l.kind==='S':D.cat==='ns'?l.kind!=='S':catOf(l)==='lh')))};}
function dsAttn(L){const t0=dnum(today()),nd=DB.cfg.nn.days||14,low=[],nn=[],ov=[];L.forEach(l=>{const dd=dnum(l.date)-t0;if(dd<0)return;const r=salesRec(l),s=seatsOf(l),g=grpSum(l);if(g.nn&&dd<=nd+7)nn.push([dd,l,g]);if(!r||r.b==null)return;const lf=r.b/s*100,tp=tgNow(r),bar=tp!=null?tp-10:(dd<=7?60:null);if(dd<=21&&bar!=null&&lf<bar)low.push([lf,l,r,dd,tp]);if(r.b>s)ov.push([r.b-s,l,r]);});
  low.sort((x,y)=>(x[0]-(x[4]==null?60:x[4]))-(y[0]-(y[4]==null?60:y[4])));nn.sort((x,y)=>x[0]-y[0]);ov.sort((x,y)=>y[0]-x[0]);return {low,nn,ov};}
function renderDash(){
  if(!$('dsTgt').hidden){$('dsState').textContent=tL('노선과 출발 월마다 목표를 입력합니다.','Enter targets by route and departure month.');renderTgt();return;}
  const D=u().ds;Object.assign(D,{span:$('dsSpan').value,stn:$('dsStn').value,cat:$('dsCat').value,grp:$('dsGrp').value});if(D.span===''){D.from=$('dsFrom').value;D.to=$('dsTo').value;}
  if(dsV!=='main'){const [a0,b0]=dsRange();$('dsFrom').value=dstr(a0);$('dsTo').value=dstr(b0);$('dsFrom').disabled=$('dsTo').disabled=D.span!=='';sxRender(dsV);return;}
  const [a,b]=dsRange(),fa=dstr(a),fb=dstr(b),days=b-a+1,rv=canRev(),td=today();$('dsFrom').value=fa;$('dsTo').value=fb;$('dsFrom').disabled=$('dsTo').disabled=D.span!=='';
  const L=ds.legs=dsLegs(D).L;
  const G=dashAgg(L,dsKeyFn(D.grp)),T=G.tot,V=aggV(T);ds.rows=G.rows;ds.tot=T;
  const k=(c,bv,s)=>`<div class="kpi ${c}"${typeof kdTip==='function'&&kdTip(s)?` title="${esc(kdTip(s))}"`:''}><b>${bv}</b><span>${s}</span></div>`;
  $('dsK').innerHTML=k('',T.n.toLocaleString()+'편','운항 편')+k('',num(T.seats)+'석','공급석')+k('sales',num(T.b)+'명','예약')+k('sales',pct(V.lf),'예약률')+k('',T.seats?num(V.left)+'석':'–','잔여석')
    +k('',T.b?sgn(T.pu)+'명':'–','7일 예약 증감')+k(V.tgd!=null&&Math.round(V.tgd)<0?'bad':V.tgd!=null&&Math.round(V.tgd)>0?'good':'',V.tgd==null?'–':sgn(V.tgd)+'%p','목표 대비')+k(V.yoy!=null&&V.yoy<0?'bad':'',V.yoy==null?'–':sgn(V.yoy)+'%','전년 대비')
    +(rv?k('sales',V.fare==null?'–':won(V.fare)+'원','평균운임')+k('sales',T.rev||T.anc?eok(T.rev+T.anc):'–','매출(여객+부가)')+k('sales',V.rask==null?'–':won(V.rask)+'원','공급석당 매출'):'')
    +k(T.gn?'bad':'',num(T.gt)+' · '+num(T.gn)+'석','블록·인센티브 · 노네임')+k('',V.flf==null?'–':Math.round(V.flf)+'% ('+T.fln+'편)','탑승률(실적 입력 편)')+k(V.entp!=null&&V.entp<50?'caution':'',V.entp==null?'–':Math.round(V.entp)+'%'+(T.old?' · 7일 경과 '+T.old:''),'입력률 · 7일 경과 편');
  {const sl=typeof salesLast==='function'?salesLast():{u:0};$('dsState').textContent=`${fa} ~ ${fb} (${days}일)`+(T.smp?` · 미입력 ${T.smp.toLocaleString()}편은 예시값`:T.n&&!T.ent?' · 입력 자료 없음':' · 입력 자료 기준')+(sl.u?` · 예약 입력 마지막 ${tsTxt(sl.u)}${sl.by?'('+sl.by+')':''}`:'')+' · 카드에 마우스를 올리면 정의 · 출처';}
  // 그래프 1: 출발 시기별
  const tg=days<=45?'day':days<=200?'week':'month',tG=dashAgg(L,dsKeyFn(tg)).rows.sort((x,y)=>x.k<y.k?-1:1);$('dsT1').textContent=tL({day:'출발일별',week:'출발 주별',month:'출발 월별'}[tg]+' 예약률','Booking rate by departure '+{day:'date',week:'week',month:'month'}[tg]);
  colChart($('dsC1'),tG.map(r=>{const v=aggV(r);return {label:tg==='month'?r.k.slice(2):r.k.slice(5,10),v:v.lf,tg:v.tg,tip:tipOf(r.k+(tg==='day'?' '+DOWK[isoDow(dnum(r.k))]:''),r)};}));
  // 그래프 2: 묶음 비교(공급석이 많은 16개)
  const gl=$('dsGrp').selectedOptions[0].textContent,big=G.rows.filter(r=>r.seats).sort((x,y)=>y.seats-x.seats).slice(0,16).sort((x,y)=>aggV(y).lf-aggV(x).lf);
  $('dsT2').textContent=SDL.lang==='en'?'Booking rate '+(i18nT(gl)||gl).replace(/^By/,'by')+(G.rows.length>16?` — top 16 by capacity (all ${G.rows.length} are in the table below)`:''):gl+' 예약률'+(G.rows.length>16?` — 공급석이 많은 16개(전체 ${G.rows.length}개는 아래 표)`:'');$('dsT3').textContent=i18nMsgL(gl+' 집계');
  rowChart($('dsC2'),big.map(r=>{const v=aggV(r);return {label:r.k,v:v.lf,tg:v.tg,tip:tipOf(r.k,r)};}));
  lineChart($('dsC3'),curve(L));
  // 우선 확인 편
  const {low,nn,ov}=dsAttn(L),it=(l,txt)=>`<button data-go="${esc(l.id)}"><span class="mono">${l.fn} ${l.from}–${l.to} ${l.date.slice(5)}</span><span>${txt}</span></button>`;
  $('dsAtt').innerHTML=`<div><h4>출발 3주 이내 · 목표 페이스보다 10%p 넘게 낮음 <span class="msg">${low.length}편</span></h4>${low.slice(0,7).map(x=>it(x[1],`${Math.round(x[0])}%${x[4]!=null?' (목표 페이스 '+Math.round(x[4])+'%)':''} · D-${x[3]}${x[2].smp?' (예시)':''}`)).join('')||'<p class="msg">없습니다.</p>'}</div>
    <div><h4>노네임 블록 · 명단 마감 임박 <span class="msg">${nn.length}편</span></h4>${nn.slice(0,7).map(x=>it(x[1],`노네임 ${x[2].nn}석 · D-${x[0]}`)).join('')||'<p class="msg">없습니다.</p>'}</div>
    <div><h4>예약이 좌석을 초과한 편 <span class="msg">${ov.length}편</span></h4>${ov.slice(0,7).map(x=>it(x[1],`+${x[0]}명${x[2].smp?' (예시)':''}`)).join('')||'<p class="msg">없습니다.</p>'}</div>`;
  $('dsAtt').querySelectorAll('[data-go]').forEach(bn=>bn.addEventListener('click',()=>gotoLeg(bn.dataset.go)));
  // 표
  const mset={};if(D.grp==='month')G.rows.forEach(r=>mset[r.k]=1);const mt=(r,f)=>{if(D.grp!=='month')return null;let s=0,n=0;for(const key in DB.tgt){const p=key.split('|');if((r===T?!mset[p[1]]:p[1]!==r.k)||DB.tgt[key][f]==null)continue;if(D.stn&&p[0].indexOf(D.stn)<0)continue;s+=DB.tgt[key][f];n++;}return n?s:null;};
  const C=ds.cols=[['n','편수',r=>r.n,num],['seats','공급석',r=>r.seats,num],['b','예약',r=>r.b,num],['lf','예약률',r=>aggV(r).lf,pct],['left','잔여석',r=>r.seats?r.seats-r.b:null,num],['tg','목표',r=>aggV(r).tg,pct],['tgd','목표 대비',r=>aggV(r).tgd,v=>v==null?'–':sgn(v)+'%p',1],['yoy','전년 대비',r=>aggV(r).yoy,v=>v==null?'–':sgn(v)+'%',1],['pu','7일 예약 증감',r=>r.b?r.pu:null,v=>v==null?'–':sgn(v),1],['gt','블록·인센(석)',r=>r.gt||null,num],['gn','노네임(석)',r=>r.gn||null,num,2],['flf','탑승률(실적)',r=>aggV(r).flf,pct],['ent','입력률',r=>aggV(r).entp,pct]];
  if(rv)C.splice(11,0,['fare','평균운임',r=>aggV(r).fare,won],['rev','매출(백만원)',r=>r.rev+r.anc||null,mil],['rask','석당 매출(원)',r=>aggV(r).rask,won]);
  if(D.grp==='month'){C.push(['tpax','목표 승객',r=>mt(r,'pax'),num],['apax','승객 달성',r=>{const t=mt(r,'pax');return t?r.b/t*100:null;},pct]);if(rv)C.push(['trev','목표 매출(백만원)',r=>mt(r,'rev'),mil],['arev','매출 달성',r=>{const t=mt(r,'rev');return t?(r.rev+r.anc)/t*100:null;},pct]);}
  const sc=C.find(c=>c[0]===ds.sort),rows=G.rows.slice().sort(sc?(x,y)=>{const p=sc[2](x),q=sc[2](y);return (p==null?1:0)-(q==null?1:0)||((p>q?1:p<q?-1:0)*ds.dir);}:(x,y)=>x.k<y.k?-1:1);ds.sorted=rows;
  const line=r=>`<tr${r===T?' class="tot"':''}><td>${esc(r.k)}</td>${C.map(c=>{const v=c[2](r);return `<td class="${c[4]===1?(v<0?'neg':v>0?'pos':''):c[4]===2&&v?'neg':''}">${c[3](v)}</td>`;}).join('')}</tr>`;
  $('dsTbl').innerHTML=`<tr><th>${esc(gl.replace('별',''))}</th>${C.map(c=>`<th><button class="sortb" data-s="${c[0]}" aria-label="${c[1]} 정렬">${c[1]}${ds.sort===c[0]?(ds.dir>0?' ▲':' ▼'):''}</button></th>`).join('')}</tr>`+(rows.length?line(T):'')+rows.map(line).join('');
  $('dsTbl').querySelectorAll('.sortb').forEach(bn=>bn.addEventListener('click',()=>{if(ds.sort===bn.dataset.s)ds.dir=-ds.dir;else{ds.sort=bn.dataset.s;ds.dir=/^(tgd|yoy)$/.test(ds.sort)?1:-1;}renderDash();}));
  $('dsRecent').innerHTML=recentHTML(8);
}
function renderTgt(){
  const st=$('tgStn').value,item=$('tgItem').value,ym0=$('tgYm').value||today().slice(0,7),ms=[],rv=canRev();u().ds.tgItem=item;
  for(let i=0,y=+ym0.slice(0,4),m=+ym0.slice(5,7);i<12;i++){ms.push(y+'-'+pad(m));if(++m>12){m=1;y++;}}
  const rs=[...new Set(DB.pats.filter(p=>!st||p.fr===st||p.to===st).map(p=>rkOf(p.fr,p.to)))].sort();let cnt=0;
  $('tgTbl').innerHTML=`<tr><th>노선</th>${ms.map(m=>`<th>${m}</th>`).join('')}</tr>`+rs.map(rk=>{const p=rk.split('–'),ok=canEdit(p[0],p[1])&&recCan('tgt')&&(item!=='rev'||recRevW('tgt'));return `<tr><td>${rk}</td>${ms.map(m=>{const t=DB.tgt[rk+'|'+m],v=t&&t[item]!=null?(item==='rev'?+(t[item]/1e6).toFixed(1):t[item]):'';if(v!=='')cnt++;return `<td class="c"><input type="number" min="0" step="any" data-rk="${rk}" data-ym="${m}" value="${v}" class="${v===''?'':'has'}" ${ok?'':'disabled'} aria-label="${rk} ${m} 목표"></td>`;}).join('')}</tr>`;}).join('');
  $('tgMsg').textContent=`${rs.length}개 노선 · 입력 칸 ${cnt}개 · 단위 ${item==='lf'?'%':item==='pax'?'명':'백만원'}`;
}
let dsV='main';
function dsTabSet(v){dsV=v;const P={main:'dsMain',tgt:'dsTgt',pace:'dsPace',fc:'dsFc',ns:'dsNs',agy:'dsAgy',prof:'dsProf',rpt:'dsRpt'};for(const k in P)$(P[k]).hidden=k!==v;
  $('dsFlt').parentNode.hidden=v==='tgt';$('dsFlt').querySelectorAll('.dsP').forEach(e=>e.hidden=v==='agy'||v==='rpt'||v==='ns');$('dsFlt').querySelectorAll('.dsM').forEach(e=>e.hidden=v!=='main');$('dsMsg').textContent='';
  $('dsPr').hidden=v!=='main';$('dsTab').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));renderDash();}
function openDash(){if(!canPage('dash'))return;const D=u().ds,so=`<option value="">전체</option>`+$('enStn').innerHTML.replace(/<option value="">[^<]*<\/option>/,'');$('dsStn').innerHTML=so;$('tgStn').innerHTML=so;$('dsSpan').value=D.span;$('dsStn').value=D.stn||'';$('tgStn').value=D.stn||'';$('dsCat').value=D.cat||'';$('dsGrp').value=D.grp||'route';if(D.span===''){$('dsFrom').value=D.from;$('dsTo').value=D.to;}
  fillRev();$('tgItem').value=canRev()||D.tgItem!=='rev'?D.tgItem||'lf':'lf';if(!$('tgYm').value)$('tgYm').value=today().slice(0,7);$('dash').hidden=false;dsTabSet('main');}
function closeDash(){$('dash').hidden=true;tipHide();dirty();refresh();}

/* ── 팀 공유: 공유 폴더에 사람마다 자기 파일 ── */
let hub=null,hubBusy=false,hubT=null,usEdit=null,hubGen=0,hubAgain=false;const HUB_STALE={stale:1};   /* 3.37.8(S33-01): 연결 세대 — 폴더를 변경하면 이전 연결 작업의 완료가 새 연결 상태를 갱신하지 않음 */
const HS={seen:{},wrote:{},beat:0,online:[],files:0,master:null,admSig:'',last:0};
const canDir=()=>typeof window.showDirectoryPicker==='function';
async function pinHash(id,pin){const s='tw|'+id+'|'+pin;try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}catch(e){return 'f'+Math.round(hash(s)*4294967295).toString(16);}}
function whoTxt(){const me=u().me,A=DB.adm;if(!me)return '이름을 입력해 주세요. 입력 기록에 이름이 남습니다.';if(!A.on)return `${me} · 권한 관리 미사용 — 누구나 모든 편을 입력할 수 있습니다.`;const x=meUser();if(!x)return `${me} · 등록되지 않은 이름입니다. 현재는 조회만 가능합니다. 관리자에게 등록을 요청하세요.`;if(!loggedIn())return `${me} · 비밀번호를 입력하고 「확인」을 누르세요. 현재는 조회만 가능합니다.`;
  return `${me} · ${ROLE[x.role]}${x.role==='E'?' · 담당 '+(x.stn||'전체'):''} · 매출 ${canRev()?'보기 · 입력 가능':'보이지 않음'}`;}
function fillRev(){const rv=recRev('bkg');document.querySelectorAll('#enItem option[data-rev],#tgItem option[data-rev]').forEach(o=>{o.hidden=o.disabled=!rv;});if(!rv&&/^(fr|rev|anc)$/.test($('enItem').value))$('enItem').value='b';{const o=document.querySelector('#tgItem option[data-rev]');if(o)o.hidden=o.disabled=!recRev('tgt');}if(!recRev('tgt')&&$('tgItem').value==='rev')$('tgItem').value='lf';}
function teamUI(msg,warn){try{pgGuard();}catch(e){}
  const on=!!hub,me=u().me,x=meUser(),st=$('teamSt');$('hbPick').hidden=on;$('hbNow').hidden=!on;$('hbOff').hidden=!on;if(on)$('hbRe').hidden=true;
  if(msg!==undefined){$('hbMsg').textContent=msg;$('hbMsg').style.color=warn?'var(--warn)':'';}
  st.textContent=on?`연결됨${HS.online.length?' · 함께 '+HS.online.length+'명':''}`:!$('hbRe').hidden?'다시 연결 필요':'연결 안 됨';st.className='tst'+(on?' on':!$('hbRe').hidden?' warn':'');{const tb=$('teamBtn');if(tb)tb.classList.toggle('off',!on&&$('hbRe').hidden);}   /* 3.100.2 연결 안 됨이면 눈에 덜 띄게(휴대폰은 숨김) */
  $('hbOn').textContent=on?`폴더 「${hub.name||''}」 · 자료 파일 ${HS.files}개 · 현재 접속자: ${HS.online.length?[...new Set(HS.online)].join(', '):'없음'}`:'';
  $('enState').textContent=on?`팀 공유 폴더 연결됨${HS.online.length?' · 함께 '+HS.online.length+'명':''}`:'이 컴퓨터에만 저장 중';
  $('enWho').textContent=me?me+(DB.adm.on?' · '+ROLE[myRole()]:''):DB.adm.on?'로그인 필요':'이름 설정';
  $('tmState').textContent=on?'공유 폴더 연결됨':'이 컴퓨터에만 저장 중';
  const mv=DB.masterV?new Date(DB.masterV):null,newer=HS.master&&HS.master.v>(DB.masterV||0);$('msAuto').checked=!!u().autoMaster;$('msGet').hidden=!newer||bsOn();$('msPub').disabled=!on||myRole()!=='A'||bsOn();if(bsOn()){$('msMsg').textContent=tL('스케줄 · 기재 기준은 회사 서버의 자료를 사용합니다. 화면 위의 「서버 저장됨」을 누르면 확인하고 등록할 수 있습니다.','The schedule and aircraft baseline comes from the company server. Select “Saved to server” at the top to review or register it.');return;}
  $('msMsg').textContent=newer?`새 팀 기준(${HS.master.by||'이름 없음'})이 등록되어 있습니다. 「즉시 수신」을 누르면 반영됩니다.`:mv?`팀 기준 ${DB.masterBy||''} · ${pad(mv.getMonth()+1)}-${pad(mv.getDate())} ${pad(mv.getHours())}:${pad(mv.getMinutes())} 버전을 사용 중입니다.`:on?'아직 팀 기준을 올린 사람이 없습니다. 각자 프로그램에 저장된 스케줄을 사용합니다.':'공유 폴더를 연결하면 사용할 수 있습니다.';
}
async function hubWrite(name,obj,H=hub,g=hubGen){if(POP||TABOFF)return;const fh=await H.getFileHandle(name,{create:true});if(POP||TABOFF)return;const w=await fh.createWritable();   // 3.44.8(S46-03): 기다린 뒤 다시 확인 — 잠겼으면 쓰던 것을 버림(abort)
  const ab=async()=>{try{await w.abort();}catch(e){}};if(TABOFF){await ab();return;}await w.write(JSON.stringify(obj));if(TABOFF){await ab();return;}await w.close();try{const f=await fh.getFile();if(g===hubGen)HS.seen[name]=f.lastModified+':'+f.size;}catch(e){}}
function masterIn(m){applyMaster(m);fillSelects();fillPickers();renderCfg();renderPats();}
async function hubSync(){
  if(POP||TABOFF||!hub||hubBusy)return;hubBusy=true;const H=hub,g=hubGen,ck=()=>{if(g!==hubGen)throw HUB_STALE;};if(!u().dev)u().dev=Math.random().toString(36).slice(2,6).padEnd(4,'0');const me=u().me,dev=u().dev,now=Date.now(),mine=safeNm(me)+'_'+dev;let n=0,files=0,wrote=0;const online=[],present=new Set(),oldMine=[],people=new Set();
  try{
    for await(const h of H.values()){if(h.kind!=='file'||!/\.json$/.test(h.name))continue;const nm=h.name;
      if(nm.indexOf('접속_')===0){const f=await h.getFile();ck();const who=nm.slice(3,-5);if(who!==mine&&now-f.lastModified<150000){let by=who.replace(/_[a-z0-9]{4}$/,'');try{by=JSON.parse(await f.text()).by||by;}catch(e){}online.push(by);}continue;}
      if(!/^(입력_|대장_|복구_|_관리|_기준스케줄|연락_)/.test(nm))continue;files++;present.add(nm);
      {const pm=/^(?:입력|대장)_(.+?)_[a-z0-9]{4}(?:_|\.json)/.exec(nm)||/^복구_(.+?)_\d{4}-\d{2}-\d{2}\.json$/.exec(nm);if(pm)people.add(pm[1]);}
      if(new RegExp('^입력_'+mine.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'_\\d{4}-\\d{2}\\.json$').test(nm))oldMine.push(nm);   // 예전 방식(출발 월만) 내 파일 → 새 파일을 쓴 뒤 정리
      const f=await h.getFile();ck();const sig=f.lastModified+':'+f.size;if(HS.seen[nm]===sig)continue;
      let o;try{o=JSON.parse(await f.text());}catch(e){ck();continue;}ck();   // 동기화가 덜 끝난 파일은 다음 차례에 다시 읽음
      HS.seen[nm]=sig;
      if(o.type==='tw-hub-adm'){n+=mergeAdm(o.adm);HS.admSig=admSig(o.adm);}
      else if(o.type==='tw-hub-master')HS.master=o;
      else if(o.type==='tw-hub-msg'){const k=msgMerge(o);if(k){n+=k;try{msgOnMerge();}catch(e){}}}   /* 3.38.0 업무 연락 */
      else if(o.type==='tw-hub-data'){n+=mergeShare(o);if(o.by===me&&o.dev===dev)HS.wrote[nm]=(o.n||0)+':'+(o.mu||0);}
    }
    if(HS.master&&HS.master.v>(DB.masterV||0)&&u().autoMaster&&!bsOn()){masterIn(HS.master);n++;}
    HS.people=people;
    if(await rvAfter())n++;ck();   // 받은 잠금 설정 반영 · 잠긴 매출 풀기 · 내 평문 잠그기
    // 내 파일이 폴더에서 없어졌으면(누가 삭제) 다시 씀
    for(const nm in HS.wrote)if(!present.has(nm)){delete HS.wrote[nm];HS.full=true;}
    if(me){const F=salesFlag(),full=HS.full||F.HALL,only=full?null:new Set(F.HDM);F.HDM.clear();
      try{const out=hubFiles(me,dev,only);for(const nm in out){const o=out[nm],sig=o.n+':'+o.mu+':'+(o.h||0)+(o.mkSig?'\u0003'+o.mkSig:'');if(HS.wrote[nm]===sig||(!o.n&&!HS.wrote[nm]))continue;await hubWrite(nm,rvOutData(o,true),H,g);ck();HS.wrote[nm]=sig;wrote++;}}
      catch(e){if(only)only.forEach(p=>F.HDM.add(p));else HS.full=true;throw e;}
      if(full){HS.full=false;F.HALL=false;for(const nm of oldMine){if(TABOFF)break;try{await H.removeEntry(nm);}catch(e){}ck();delete HS.seen[nm];}}
      {const mo=msgOut(me),nm='연락_'+mine+'.json';if(mo){const sig=mo.n+':'+mo.h;if(HS.wrote[nm]!==sig){await hubWrite(nm,mo,H,g);ck();HS.wrote[nm]=sig;wrote++;}}}   /* 3.38.0 업무 연락: 내가 쓴 글 · 채널 · 조직도 */
      if(now-HS.beat>60000){await hubWrite('접속_'+mine+'.json',{at:now,by:me},H,g);ck();HS.beat=now;}
      if((DB.adm.u||DB.adm.rv)&&myRole()==='A'&&admSig(DB.adm)!==HS.admSig){const snap=JSON.parse(JSON.stringify(DB.adm)),sg=admSig(snap);await hubWrite('_관리.json',{type:'tw-hub-adm',ver:1,adm:snap},H,g);ck();HS.admSig=sg;}   /* 3.37.7(S32-01): 쓸 내용과 서명을 같은 시점에 고정 — 쓰는 동안 바뀐 것은 다음 동기화에서 씀 */}
    HS.online=online;HS.files=files;HS.last=now;const d=new Date();
    teamUI(`연결됨 · ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} 동기화${n?` · 받은 변경 ${n}건`:''}${wrote?` · 내 파일 ${wrote}개 올림`:''}${me?'':' · 이름을 설정해야 내 입력이 공유됩니다'}`,!me);
    if(n)afterMerge();
  }catch(e){if(e===HUB_STALE||g!==hubGen){if(n)afterMerge();return;}   /* 이전 연결의 작업 — 받은 자료만 반영하고 연결 상태는 건드리지 않음 */
    const na=e&&(e.name==='NotAllowedError'||e.name==='SecurityError');if(na){hub=null;$('hbRe').hidden=false;}teamUI(na?'폴더 접근 권한이 해제되었습니다. 「공유 폴더 재연결」을 눌러 주세요.':'공유 폴더에서 읽기 또는 쓰기에 실패했습니다. 폴더가 열리는지 확인해 주세요. 잠시 후 다시 시도합니다.',1);}
  finally{hubBusy=false;if(hubAgain&&hub){hubAgain=false;setTimeout(hubSync,0);}}   /* 진행 중 작업 때문에 새 연결의 첫 동기화를 건너뛰었으면 끝난 뒤 다시 실행 */
}
function enKeep(){const a=document.activeElement;if(a&&a.tagName==='INPUT'&&$('enTbl').contains(a)){const k=a.dataset.k,row=a.dataset.row,v=a.value;renderEntry();const nx=[...$('enTbl').querySelectorAll('input')].find(i=>k?i.dataset.k===k:i.dataset.row===row);if(nx){nx.value=v;nx.focus();}}else renderEntry();}
function afterMerge(){clearTimeout(saveT);saveT=setTimeout(saveNow,300);fillRev();supOnMerge();try{ntcBar();if(!$("pAdm").hidden)renderAdm();}catch(e){}
  if(!$('team').hidden)renderTeam();
  if(!$('pSched').hidden){fillSelects();renderChx();}
  if(!$('gdlg').hidden)return;
  if(!$('dash').hidden){const a=document.activeElement;if(!(a&&a.tagName==='INPUT'&&$('tgTbl').contains(a)))renderDash();}
  else if(!$('entry').hidden)enKeep();
  else if(!drag)refresh();}
function shareLater(){if(!hub)return;clearTimeout(hubT);hubT=setTimeout(hubSync,1500);}
async function hubRecover(){const m=$('thinMsg');if(!hub){m.textContent='팀 공유 폴더가 연결돼 있어야 합니다. 오른쪽 위 「팀 공유」에서 먼저 연결해 주세요.';return;}
  if(DB.adm.on&&myRole()!=='A'){m.textContent='관리자만 할 수 있습니다.';return;}
  await hubSync();const files=recoverFiles(HS.people||new Set());const names=Object.keys(files);
  if(!names.length){m.textContent='공유 폴더에서 누락된 입력자 기록이 없습니다. 모든 입력자의 파일이 폴더에 있습니다.';return;}
  try{for(const nm of names)await hubWrite(nm,rvOutData(files[nm],true));m.textContent=`복구 파일 ${names.length}개를 공유 폴더에 만들었습니다: ${names.map(x=>x.replace(/^복구_|_\d{4}-\d{2}-\d{2}\.json$/g,'')).join(', ')}. 다른 사람 프로그램에도 다음 동기화 때 합쳐집니다.`;}
  catch(e){m.textContent='복구 파일을 저장하지 못했습니다. 공유 폴더 연결을 확인해 주세요.';}}
async function hubLink(h){hub=h;hubGen++;if(hubBusy)hubAgain=true;HS.seen={};HS.wrote={};HS.beat=0;HS.admSig='';HS.full=true;try{await Store.set('hubH',h);}catch(e){}if(u().me)claimMine(u().me);teamUI('연결 중…');await hubSync();}
// 사용 화면 체크 칸: 모두 선택 = 제한 없음(undefined)
function pgFill(){for(const id of ['usPg','gpPg']){const el=$(id);if(el.dataset.ok)continue;el.dataset.ok='1';el.insertAdjacentHTML('beforeend',PAGES_SEL.map(k=>`<label class="chk"><input type="checkbox" data-pg="${k}" checked> ${k==='stn'?'지점 현황 · 보고 · 성과 · 정기 업무':k==='mkt'?'시장 분석 · 공급 동향':PGN[k]}</label>`).join(''));}}
function pgSet(id,v){pgFill();const set=v==null?null:v.split(',');$(id).querySelectorAll('[data-pg]').forEach(i=>i.checked=!set||set.includes(i.dataset.pg));}
function pgGet(id){const on=[...$(id).querySelectorAll('[data-pg]')].filter(i=>i.checked).map(i=>i.dataset.pg);return on.length===PAGES_SEL.length?undefined:on.join(',');}
function renderUsers(){if(window.usJobSync)setTimeout(window.usJobSync,0);if(typeof lgSrv==='function'&&lgSrv())return renderUsersSrv();{const sb=$('usSrvBox');if(sb)sb.hidden=true;}{const sb=$('usSsoBox');if(sb)sb.hidden=true;}
  const A=DB.adm,adm=myRole()==='A',xs=Object.values(A.users).filter(x=>!x.del).sort((a,b)=>(a.lid||'~')<(b.lid||'~')?-1:(a.lid||'~')>(b.lid||'~')?1:a.nm<b.nm?-1:1);
  $('usNote').innerHTML=A.on?(adm?'로그인 계정과 권한을 관리합니다. 발급한 ID로 로그인한 사람만 프로그램을 사용할 수 있고, 담당 공항 · 매출 표시 · 사용 화면이 사용자별로 적용됩니다.':'계정 발급과 권한 변경은 관리자만 할 수 있습니다.'):'아직 계정이 없어 로그인 없이 누구나 모든 기능을 사용할 수 있습니다(시연 · 정식 사용 전). 정식으로 쓰기 시작할 때 아래에 <b>본인(관리자)</b>을 등록하면 관리자 ID가 발급되고, 다음에 프로그램을 열 때부터 로그인 화면이 표시됩니다.';
  ['usNm','usDept','usRole','usStn','usRev','usSave','usNew','usExp'].forEach(id=>$(id).disabled=!adm);usDpDraw();pgFill();document.querySelectorAll('#usPg input').forEach(i=>i.disabled=!adm);$('gpForm').hidden=true;
  if(!A.on){$('usRole').value='A';$('usRole').disabled=true;if(!$('usNm').value)$('usNm').value=u().me||'';}
  $('usSave').textContent=usEdit?'저장':A.on?'ID 발급':'관리자 ID 발급';$('usExp').hidden=!A.on;
  $('usCount').textContent=xs.length+'명';renderRv();
  const st=x=>x.tmp?'<span class="stw">임시 비밀번호</span>':x.pin?'사용 중':'<span class="stw">비밀번호 없음</span>';
  {const ad=$('usAud');if(ad){ad.hidden=myRole()!=='A'||!A.on;if(!ad.hidden&&typeof audHTML==='function')ad.innerHTML=audHTML();}}
  $('usTbl').innerHTML='<tr><th>ID</th><th>이름</th><th>부서</th><th>권한</th><th>담당 공항</th><th>매출</th><th>사용 화면</th><th>상태</th><th>수정 일시</th><th>관리</th></tr>'+(xs.map(x=>{const d=new Date(x.u||0),dup=x.lid&&xs.filter(y=>(y.lid||'').toUpperCase()===x.lid.toUpperCase()).length>1;return `<tr><td class="c mono">${esc(x.lid||'–')}${dup?'<br><small class="cwwarn" title="다른 기기 · 탭 자료가 합쳐져 같은 ID가 둘 이상입니다. 하나를 삭제하거나 비밀번호를 초기화해 주세요.">ID 중복</small>':''}</td><td>${esc(x.nm)}</td><td>${esc(x.dept||'–')}</td><td class="c">${ROLE[x.role]}</td><td class="c mono">${x.role==='E'?esc(x.stn||'전체'):'전체'}</td><td class="c">${x.role==='A'||x.rev?'보기 · 입력':'–'}</td><td class="c" title="${x.role==='A'||x.pg==null?'':esc(x.pg.split(',').map(k=>PGN[k]||k).join(' · '))}">${x.role==='A'||x.pg==null?'전체':x.pg.split(',').filter(k=>PGN[k]&&!PGDER[k]).length+' / '+PAGES_SEL.length}</td><td class="c">${st(x)}</td><td class="c mono">${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}</td><td class="c nw">${adm?`<button class="btn sm" data-ue="${x.id}">수정</button> <button class="btn sm" data-up="${x.id}">비밀번호 초기화</button> <button class="btn sm danger" data-ud="${x.id}">삭제</button>`:'–'}</td></tr>`;}).join('')||'<tr><td colspan="10" class="c">등록된 사용자가 없습니다.</td></tr>');
  const admins=()=>Object.values(A.users).filter(x=>!x.del&&x.role==='A').length;
  $('usTbl').querySelectorAll('[data-ue]').forEach(b=>b.addEventListener('click',()=>{const x=A.users[b.dataset.ue];usEdit=x.id;$('usNm').value=x.nm;$('usDept').value=x.dept||'';$('usRole').value=x.role;$('usStn').value=x.stn||'';$('usRev').checked=!!x.rev;pgSet('usPg',x.pg);if($('usJob')){$('usJob').value=x.job||'gen';$('usBase').value=x.jbase||'ICN';window.usJobSync&&window.usJobSync();if(x.rank)$('usRank').value=x.rank;}$('usEditing').textContent=i18nMsgL(`— ${x.lid||''} 「${x.nm}」 수정 중`);{const w=$('usLidW');if(w)w.hidden=true;}$('usMsg').textContent=i18nMsgL('ID와 비밀번호는 그대로 유지됩니다.');$('usIss').hidden=true;renderUsers();}));
  $('usTbl').querySelectorAll('[data-up]').forEach(b=>arm(b,async()=>{const x=A.users[b.dataset.up],pw=lgGenPw();if(typeof audLog==='function')audLog('reset',x,'비밀번호 초기화(관리자)');x.pin=await pinHash(x.id,pw);x.tmp=1;delete x.auto;x.ed=1;x.u=Date.now();dirty();saveNow();renderTeam();usIssued(x,pw,'비밀번호를 초기화했습니다');},()=>{const x=A.users[b.dataset.up];return `「${x.nm}」(${x.lid||''})의 비밀번호를 초기화하고 임시 비밀번호를 새로 발급합니다. 지금 비밀번호는 사용할 수 없게 됩니다. 진행하시겠습니까?`;}));
  $('usTbl').querySelectorAll('[data-ud]').forEach(b=>arm(b,()=>{const x=A.users[b.dataset.ud];if(x.role==='A'&&admins()<=1){$('usMsg').textContent='마지막 관리자는 삭제할 수 없습니다. 다른 관리자를 먼저 발급하세요.';return;}if(x.id===u().uid){$('usMsg').textContent='지금 로그인한 본인 계정은 삭제할 수 없습니다.';return;}x.del=1;x.u=Date.now();if(usEdit===x.id){usEdit=null;$('usEditing').textContent='';}dirty();saveNow();renderTeam();$('usMsg').textContent=`「${x.nm}」(${x.lid||''}) 삭제됨 — 이 ID로는 더 이상 로그인할 수 없습니다.`;},()=>{const x=A.users[b.dataset.ud];return `사용자 「${x.nm}」(${x.lid||''}) — ${DELQ}`;}));
}
/* ── 3.50.0 로그인 하나로: 서버가 있는 사이트의 「사용자 · 권한」 = 서버 계정(admin/users). 어느 기기에서 수정해도 모두에게 같음 ── */
const US={rows:null,aud:[],err:'',busy:0,iss:null,mv:null};
const usSrvAdm=()=>{try{const x=AUTH.ok&&meUser();return !!(x&&x.srv&&x.role==='A'&&typeof GS!=='undefined'&&GS.on);}catch(e){return false;}};
async function usSrvLoad(){if(US.busy)return;US.busy=1;try{const [r,a]=await Promise.all([gApi('GET','admin/users'),gApi('GET','admin/audit?k=auth')]);US.rows=r.ok?(r.users||[]):[];US.err=r.ok?'':(r.err||'계정 목록을 불러오지 못했습니다.');US.aud=a.ok?(a.rows||[]):[];try{const c=await gApi('GET','cfg');if(c.ok&&GS.cfg)GS.cfg.demo=c.demo;}catch(e){}}finally{US.busy=0;}if(!$('tmUsers').hidden)renderUsers();}
const usOld=()=>Object.values((DB.adm||{}).users||{}).filter(x=>x&&!x.del&&!x.srv&&x.id!==LG_MAKER);
const US_ACT={login:'로그인',fail:'로그인 실패',lock:'로그인 잠금',pw:'비밀번호 변경',setup:'첫 관리자 등록',recover:'복구 키로 재설정',recover_fail:'복구 키 불일치',user_new:'ID 발급',user_reset:'비밀번호 초기화',user_del:'계정 삭제',user_edit:'계정 수정',settings:'설정 변경'};
function usJobT(x){if(!x.job)return '<span class="stw" title="인사 카드가 없습니다. 수정에서 직군을 선택하면 인사 카드가 만들어집니다">직군 미지정</span>';const o=$('usJob')&&[...$('usJob').options].find(y=>y.value===x.job),n=o?o.textContent:x.job;return esc(n)+(x.rank&&['fc','cc'].includes(x.job)?` <small class="mono">${esc(x.rank)}</small>`:'')+(x.job==='gen'&&(/승무/.test((x.dept||'')+(x.ttl||''))||/^(부?기장|사무장)$/.test(x.ttl||''))?' <span class="stw" title="부서 · 직책이 승무원인데 직군이 일반직입니다">직군 확인</span>':'');}   /* 3.140.0 직군 열 — 미지정 · 승무원인데 일반직이면 표시 */
function renderUsersSrv(){const adm=usSrvAdm(),me=AUTH.ok?meUser():null,mk=!!(me&&me.id===LG_MAKER),box=$('usSrvBox');try{ssoBoxDraw();}catch(e){}
  {const f=$('usFoot');if(f&&!f.dataset.srv){f.dataset.srv='1';f.textContent='로그인 · 비밀번호 · 권한은 서버에서 확인합니다(Garrula · 그룹웨어 · 인사 자료도 서버가 권한을 다시 검사). 바차트 · 영업 자료처럼 이 기기나 공유 폴더에 저장되는 자료는 화면에서 사용 · 입력 · 매출 표시를 제한하는 방식이므로, 파일에서도 매출을 숨기려면 위 「매출 암호 잠금」을 켜고 폴더 열람 범위는 폴더 공유 설정에서 지정해 주세요.';}}
  $('usNote').innerHTML=adm?'계정은 <b>서버 한 곳</b>에서 관리합니다. 여기서 발급 · 수정한 ID와 권한은 어느 기기 · 어느 브라우저에서 로그인해도 같고, Garrula(메신저) · 그룹웨어 · 인사도 같은 계정을 사용합니다.':mk?'지금은 이 기기 시연 계정(메이커)입니다. 계정 발급 · 권한 변경은 서버 계정의 관리자로 로그인해야 할 수 있습니다.':'계정 발급과 권한 변경은 관리자만 할 수 있습니다.';
  ['usNm','usDept','usRole','usStn','usRev','usSave','usNew'].forEach(id=>$(id).disabled=!adm);pgFill();document.querySelectorAll('#usPg input').forEach(i=>i.disabled=!adm);$('gpForm').hidden=true;$('usExp').hidden=true;usDpDraw();
  $('usSave').textContent=usEdit?'저장':'ID 발급';renderRv();
  if(!adm){$('usCount').textContent='';$('usTbl').innerHTML='<tr><td class="c">관리자로 로그인하면 계정 목록이 표시됩니다.</td></tr>';$('usAud').hidden=true;if(box)box.hidden=true;return;}
  if(!US.rows){$('usCount').textContent='';$('usTbl').innerHTML='<tr><td class="c">불러오는 중입니다…</td></tr>';usSrvLoad();return;}
  {const c=$('usCount');if(c&&!$('usQ')){const i=document.createElement('input');i.id='usQ';i.type='search';i.className='gwq usq';i.placeholder='ID · 이름 · 부서 · 권한 검색';i.setAttribute('aria-label','등록된 사용자 검색');c.parentNode.after(i);}}
  const qq=(USQ||'').trim().toLowerCase(),all=US.rows.slice().sort((a,b)=>(a.lid||'~')<(b.lid||'~')?-1:(a.lid||'~')>(b.lid||'~')?1:a.nm<b.nm?-1:1),xs=qq?all.filter(x=>[x.lid,x.nm,x.dept,ROLE[x.role],x.stn,x.mk?'메이커':''].some(v=>String(v||'').toLowerCase().includes(qq))):all;$('usCount').textContent=i18nMsgL((qq?`${xs.length} / ${all.length}명`:xs.length+'명')+(US.err?' · '+US.err:''));
  const st=x=>(x.inv?'<span class="stw">ID 미발급</span>':x.sx?tL('회사 계정만','Company account only'):x.must_change?'<span class="stw">임시 비밀번호</span>':'사용 중')+(x.tf?' <small class="okc" title="2단계 인증 켬">2단계</small>':''),pgT=x=>x.role==='A'||x.pg==null?'전체':x.pg.split(',').filter(k=>PGN[k]&&!PGDER[k]).length+' / '+PAGES_SEL.length;
  $('usTbl').innerHTML='<tr><th>ID</th><th>이름</th><th>부서</th><th>직군</th><th>권한</th><th>담당 공항</th><th>매출</th><th>사용 화면</th><th>상태</th><th>수정 일시</th><th>관리</th></tr>'+(xs.map(x=>{const d=new Date(x.u||0);return `<tr><td class="c mono">${esc(x.lid||'–')}</td><td><button type="button" class="lnk usvnm" data-usview="${esc(x.id)}" title="상세 · 권한 보기">${esc(x.nm)}</button>${x.mk?' <small class="msg">메이커</small>':''}</td><td>${esc(x.dept||'–')}</td><td class="c nw">${usJobT(x)}</td><td class="c">${ROLE[x.role]||esc(x.role)}</td><td class="c mono">${x.role==='E'?esc(x.stn||'전체'):'전체'}</td><td class="c">${x.role==='A'||x.rev?'보기 · 입력':'–'}</td><td class="c">${pgT(x)}</td><td class="c">${st(x)}</td><td class="c mono nw">${x.u?`${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`:'–'}</td><td class="c nw"><button class="btn sm" data-se="${esc(x.id)}">수정</button> <button class="btn sm" data-sp="${esc(x.id)}">비밀번호 초기화</button>${x.tf?` <button class="btn sm" data-stf="${esc(x.id)}">2단계 끄기</button>`:''}${GS.me&&GS.me.mk&&x.role==='A'&&!x.bot?` <button class="btn sm" data-smk="${esc(x.id)}">${x.mk?'메이커 해제':'메이커 지정'}</button>`:''} <button class="btn sm danger" data-sd="${esc(x.id)}">삭제</button></td></tr>`;}).join('')||'<tr><td colspan="10" class="c">등록된 사용자가 없습니다.</td></tr>');
  const by=id=>US.rows.find(x=>x.id===id);
  $('usTbl').querySelectorAll('[data-se]').forEach(b=>b.addEventListener('click',()=>{const x=by(b.dataset.se);if(!x)return;usEdit=x.id;$('usNm').value=x.nm;$('usDept').value=x.dept||'';USD.hq=typeof orgHqOf==='function'?orgHqOf(x.dept||''):'';$('usRole').value=x.role;$('usStn').value=(x.stn||'').split(',').join(', ');$('usRev').checked=!!x.rev;pgSet('usPg',x.pg==null?null:x.pg);
    $('usJob').value=x.job||'gen';$('usBase').value=x.jbase||(['fc','cc'].includes(x.job)?'':'ICN');window.usJobSync();
    if(['fc','cc'].includes(x.job))$('usRank').value=x.rank||'';
    $('usEditing').textContent=i18nMsgL(`— ${x.lid||''} 「${x.nm}」 수정 중`);{const w=$('usLidW');if(w)w.hidden=true;}$('usMsg').textContent=i18nMsgL('ID와 비밀번호는 그대로 유지됩니다.');$('usIss').hidden=true;renderUsers();}));
  $('usTbl').querySelectorAll('[data-sp]').forEach(b=>arm(b,async()=>{const x=by(b.dataset.sp);if(!x)return;const r=await gApi('POST',`admin/users/${gE(x.id)}/reset`,x.lid?{}:{auto:1});if(!r.ok){$('usMsg').textContent=r.err||'초기화하지 못했습니다.';return;}const lid=r.lid||x.lid;US.rows=null;renderUsers();usIssued({nm:x.nm,dept:x.dept,lid},r.tmp,'비밀번호를 초기화했습니다');},()=>{const x=by(b.dataset.sp)||{};return `「${x.nm}」(${x.lid||'ID 미발급'})의 비밀번호를 초기화하고 임시 비밀번호를 새로 발급합니다. 지금 비밀번호는 사용할 수 없게 되고, 로그인된 기기는 모두 로그아웃됩니다. 진행하시겠습니까?`;}));
  $('usTbl').querySelectorAll('[data-stf]').forEach(b=>arm(b,async()=>{const x=by(b.dataset.stf);if(!x)return;const r=await gApi('POST',`admin/users/${gE(x.id)}/tfoff`,{});$('usMsg').textContent=r.ok?`「${x.nm}」의 2단계 인증을 껐습니다. 로그인된 기기는 모두 로그아웃되었고, 다음 로그인 뒤 본인이 다시 켜야 합니다.`:(r.err||'끄지 못했습니다.');US.rows=null;renderUsers();},()=>{const x=by(b.dataset.stf)||{};return `「${x.nm}」(${x.lid||''})의 2단계 인증을 끕니다(휴대폰을 잃었을 때). 본인 확인을 한 뒤에만 진행하세요. 로그인된 기기는 모두 로그아웃됩니다. 진행하시겠습니까?`;}));   /* 3.91.0 */
  $('usTbl').querySelectorAll('[data-smk]').forEach(b=>arm(b,async()=>{const x=by(b.dataset.smk);if(!x)return;const on=!x.mk,r=await gApi('POST',`admin/users/${gE(x.id)}/maker`,{on});$('usMsg').textContent=r.ok?`「${x.nm}」(${x.lid||''})${on?'을 메이커로 지정했습니다. 다음 로그인부터 모든 시스템 · 모든 범위 권한이 적용됩니다.':'의 메이커 지정을 해제했습니다.'}`:(r.err||'처리하지 못했습니다.');US.rows=null;renderUsers();},()=>{const x=by(b.dataset.smk)||{};return x.mk?`「${x.nm}」(${x.lid||''})의 메이커 지정을 해제합니다. 관리자 권한은 그대로 남습니다. 진행하시겠습니까?`:`「${x.nm}」(${x.lid||''})을 메이커(최상위 관리자)로 지정합니다. 모든 시스템 · 모든 범위(급여 단독 확정 포함) 권한을 갖게 됩니다. 진행하시겠습니까?`;}));   /* 3.101.2 메이커 지정 · 해제(메이커만, 관리자 계정만) */
  $('usTbl').querySelectorAll('[data-sd]').forEach(b=>arm(b,async()=>{const x=by(b.dataset.sd);if(!x)return;const r=await gApi('POST',`admin/users/${gE(x.id)}/del`,{});if(!r.ok){$('usMsg').textContent=r.err||'삭제하지 못했습니다.';return;}if(usEdit===x.id){usEdit=null;$('usEditing').textContent='';}US.rows=null;renderUsers();$('usMsg').textContent=`「${x.nm}」(${x.lid||''}) 삭제됨 — 이 ID로는 더 이상 로그인할 수 없습니다.`;},()=>{const x=by(b.dataset.sd)||{};return `사용자 「${x.nm}」(${x.lid||''}) — ${DELQ}`;}));
  /* 옛 계정(이 기기 전용) 옮기기 · 시연 계정 문 */
  if(box){const O=usOld(),demo=!(GS.cfg&&GS.cfg.demo===0);box.hidden=false;
    box.innerHTML=`<h3>시연 계정(메이커)</h3><div class="fields"><label class="chk"><input type="checkbox" id="usDemo"${demo?' checked':''}> 로그인 화면에서 시연 계정(메이커 · ID 1)으로 로그인 허용</label></div><div class="msg">시연 비밀번호(1)로 들어가면 서버에 닿지 않는 「이 기기 시연판」입니다. ID 「1」 · 「메이커」 · 「maker」에 메이커 계정의 서버 비밀번호(8자 이상)를 입력하면 메이커(최상위 관리자)로 로그인됩니다. 시연을 꺼도 서버 메이커 계정은 사용할 수 있습니다. 같은 ID가 직원 계정으로 등록돼 있으면 그 등록 ID가 먼저입니다. 실제 업무에 쓰기 시작하면 꺼 두는 것을 권합니다. 끄면 모든 기기에서 서버 계정으로만 로그인할 수 있습니다.</div>`
      +(O.length?`<h3>이 기기에만 있는 옛 계정 ${O.length}개</h3><div class="msg">서버를 사용하기 전에 이 브라우저에 만들어 둔 계정입니다. 이제 로그인에 사용되지 않습니다. 서버 계정으로 옮기면 같은 ID · 이름 · 권한으로 서버에 새로 만들고 임시 비밀번호를 발급합니다(비밀번호는 옮길 수 없습니다). 서버에 같은 ID가 이미 있으면 건너뜁니다.</div><div class="tscroll"><table class="usold"><tr><th>ID</th><th>이름</th><th>부서</th><th>권한</th></tr>${O.map(x=>`<tr><td class="c mono">${esc(x.lid||'–')}</td><td>${esc(x.nm)}</td><td>${esc(x.dept||'–')}</td><td class="c">${ROLE[x.role]||''}</td></tr>`).join('')}</table></div><div class="fields"><button class="btn pri" id="usOldMv">서버 계정으로 옮기기</button><button class="btn danger" id="usOldDel">이동하지 않고 삭제</button></div><div class="msg" id="usOldMsg"></div>`:'')
      +(US.mv?`<div class="msg" id="usMvRes"><b>옮기기 결과</b> — 성공 ${US.mv.ok} · 같은 ID라 건너뜀 ${US.mv.dup}${US.mv.dupIds.length?`(${US.mv.dupIds.map(esc).join(', ')}${US.mv.dup>US.mv.dupIds.length?' …':''})`:''} · 실패 ${US.mv.bad.length}${US.mv.left?` · 미처리 ${US.mv.left}(연결을 확인한 뒤 다시 누르면 이어서 옮깁니다)`:''}${US.mv.bad.length?'<br>'+US.mv.bad.map(b=>`${esc(b.lid)} 「${esc(b.nm)}」: ${esc(b.err)}`).join('<br>'):''}</div>`:'')
      +(US.iss?`<div class="usiss"><b>옮긴 계정의 임시 비밀번호</b> — 이 화면을 닫으면 다시 볼 수 없습니다. 받은 사람은 첫 로그인 때 새 비밀번호로 변경합니다.<div class="tscroll"><table class="usold"><tr><th>ID</th><th>이름</th><th>임시 비밀번호</th></tr>${US.iss.map(x=>`<tr><td class="c mono">${esc(x.lid)}</td><td>${esc(x.nm)}</td><td class="c mono">${esc(x.tmp)}</td></tr>`).join('')}</table></div><button class="btn sm" id="usOldCp">복사</button></div>`:'');
    $('usDemo').addEventListener('change',async e=>{const on=e.target.checked,r=await gApi('POST','admin/demo',{on});if(!r.ok){e.target.checked=!on;noticeMsg(r.err||'저장하지 못했습니다.',1);return;}if(GS.cfg)GS.cfg.demo=on?1:0;try{localStorage.setItem('sdDemo',on?'1':'0');}catch(e){}noticeMsg(on?'시연 계정으로 들어가기를 허용했습니다.':'시연 계정 로그인을 차단했습니다. 서버 계정으로만 로그인할 수 있습니다.');});
    if(O.length){arm($('usOldMv'),usOldMove,`이 기기의 옛 계정 ${O.length}개를 서버 계정으로 옮기시겠습니까? 임시 비밀번호가 새로 발급됩니다.`);arm($('usOldDel'),()=>{const t=Date.now();usOld().forEach(x=>{x.del=1;x.u=t;x.ed=1;});dirty();saveNow();renderUsers();noticeMsg('이 기기의 옛 계정을 삭제했습니다.');},`이 기기의 옛 계정 ${O.length}개를 서버로 옮기지 않고 삭제하시겠습니까? 서버 계정에는 영향이 없습니다.`);}
    if(US.iss){const c=$('usOldCp');if(c)c.onclick=()=>clip('Liberaura Works 계정(임시 비밀번호)\n'+US.iss.map(x=>`${x.lid}\t${x.nm}\t${x.tmp}`).join('\n')).then(()=>{c.textContent='복사됨';}).catch(()=>{});}}
  const ad=$('usAud');ad.hidden=false;ad.innerHTML=`<h3>보안 기록 <span class="msg">서버 · 최근 100건(로그인 · 실패 · 비밀번호 · 계정 변경)</span></h3><div class="tscroll"><table><tr><th>일시</th><th>구분</th><th>대상</th><th>처리한 사람</th></tr>${US.aud.map(r=>{const d=new Date(r.t);return `<tr><td class="c mono nw">${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}</td><td class="c">${/fail|lock/.test(r.act)?'<span class="stw">'+(US_ACT[r.act]||esc(r.act))+'</span>':(US_ACT[r.act]||esc(r.act))}</td><td>${esc(r.tgt||'')}</td><td class="c">${esc(r.nm||'–')}</td></tr>`;}).join('')||'<tr><td colspan="4" class="c">기록이 없습니다.</td></tr>'}</table></div>`;}
async function usOldMove(){const O=usOld(),t=Date.now(),R={ok:[],dup:[],bad:[],left:0};
  const taken=new Set((US.rows||[]).map(y=>(y.lid||'').toLowerCase()).filter(Boolean));   /* 서버에 있는 ID + 이번에 만든 ID(대소문자 구분 없이) */
  const gone=x=>{x.del=1;x.u=t;x.ed=1;};
  for(let i=0;i<O.length;i++){const x=O[i],okId=/^[A-Za-z0-9._-]{1,30}$/.test(x.lid||''),k=okId?x.lid.toLowerCase():'';
    if(okId&&taken.has(k)){R.dup.push(x.lid);gone(x);continue;}   /* 같은 ID가 이미 서버에 있거나 이번에 먼저 옮김 → 건너뛰고 계속 */
    const pg=x.role==='A'||x.pg==null?'':x.pg.split(',').filter(q=>PGN[q]).join(',');   /* 지금 판에 없는 화면 이름은 뺌(W500-04) */
    const r=await gApi('POST','admin/users',Object.assign(okId?{lid:x.lid}:{auto:1},{nm:x.nm,dept:usDpOn()&&!GS.depts.some(d=>d.nm===x.dept)?'':(x.dept||''),role:x.role,stn:(x.stn||'').replace(/\s+/g,''),rev:x.rev?1:0,pg}));
    if(r.ok){const lid=r.lid||x.lid;taken.add(lid.toLowerCase());R.ok.push({lid,nm:x.nm,tmp:r.tmp});gone(x);continue;}
    if(okId&&/이미 쓰는 ID/.test(r.err||'')){R.dup.push(x.lid);taken.add(k);gone(x);continue;}   /* 지운 서버 계정의 ID도 다시 쓰지 않음 */
    if(r.net||r.status===401||r.status===403){R.left=O.length-i;R.bad.push({lid:x.lid||'–',nm:x.nm,err:r.err||'연결하지 못했습니다.'});break;}   /* 연결 · 로그인 문제면 멈추고 나머지는 그대로 */
    R.bad.push({lid:x.lid||'–',nm:x.nm,err:r.err||'옮기지 못했습니다.'});}
  if(R.ok.length||R.dup.length){dirty();saveNow();}
  US.iss=R.ok.length?R.ok:null;US.mv={ok:R.ok.length,dup:R.dup.length,bad:R.bad,left:R.left,dupIds:R.dup.slice(0,8)};US.rows=null;renderUsers();
  noticeMsg(`옛 계정 옮기기: 성공 ${R.ok.length} · 같은 ID라 건너뜀 ${R.dup.length} · 실패 ${R.bad.length}${R.left?` · 미처리 ${R.left}`:''}`,R.bad.length?1:0);}
/* 발급 정보(ID · 임시 비밀번호) — 이 화면에서 한 번만 보여 줌 */
function usIssued(x,pw,head,rc,first){const t=`Liberaura 계정\n이름: ${x.nm}${x.dept?' ('+x.dept+')':''}\nID: ${x.lid}\n임시 비밀번호: ${pw}${rc?'\n관리자 복구 코드: '+rc:''}\n첫 로그인 때 새 비밀번호로 변경합니다.`;
  const el=$('usIss');el.hidden=false;el.innerHTML=`<b>${head}</b> — ${esc(x.nm)}${x.dept?' · '+esc(x.dept):''}<div class="usiss2">${[['ID',x.lid],['임시 비밀번호',pw]].concat(rc?[['복구 코드',rc]]:[]).map(([l,v])=>`<span>${l} <b class="mono uscv">${esc(v)}</b><button class="btn sm uscp" data-cpv="${esc(v)}" title="${l}만 복사">복사</button></span>`).join('')}<button class="btn sm" id="usIssCp">안내문 전체 복사</button></div><div class="msg">${first?'로그인이 켜졌습니다. 지금은 이대로 계속 쓰고, <b>다음에 프로그램을 열 때부터 로그인 화면</b>이 표시됩니다. 위 ID와 임시 비밀번호로 로그인한 뒤 자기 비밀번호로 변경합니다. 복구 코드는 비밀번호를 잊었을 때 필요하므로 별도로 기록해 두세요. ':''}이 화면을 닫으면 임시 비밀번호${rc?'와 복구 코드':''}를 다시 볼 수 없습니다.${first?'':' 받은 사람에게 전달하세요. 첫 로그인 때 자기 비밀번호로 변경합니다.'}</div>`;
  $('usIssCp').onclick=()=>clip(t).then(()=>{$('usIssCp').textContent='복사됨';}).catch(()=>{});
  el.querySelectorAll('[data-cpv]').forEach(b=>b.onclick=()=>clip(b.dataset.cpv).then(()=>{b.textContent='복사됨';setTimeout(()=>{b.textContent='복사';},1500);}).catch(()=>{}));}   /* 3.102.0: 값마다 따로 복사(옆 글자 섞이지 않게) */
function renderTeam(){teamUI();if(!$('tmUsers').hidden)renderUsers();if(!$('tmRecent').hidden)$('tmRecentList').innerHTML=recentHTML(60);}
function tmTabSet(v){if(v==='users'){US.rows=null;US.iss=null;US.mv=null;}$('tmAcct').hidden=v!=='acct';if(v==='acct')renderAcct();$('tmLink').hidden=v!=='link';$('tmUsers').hidden=v!=='users';$('tmRecent').hidden=v!=='recent';$('tmTab').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));renderTeam();}
function openTeam(tab){/* 3.45.2: 도움말 · 인쇄 미리 보기가 열린 채 설정 창을 열면 그 뒤에 가려져 「반응 없음」으로 보였음 → 먼저 닫음 */try{if(!$('help').hidden)helpHide();if(!$('prn').hidden)closePrn();}catch(e){}
  /* 3.45.3: 작은 창(변경 이력 · 대체편 등, z 130)이 열린 채 설정을 열면 그 창 뒤에 깔렸음 → 그때만 설정 창을 그 위로 올림(닫을 때 되돌림) */
  try{$('team').style.zIndex=ovOpen().some(x=>x.id!=='team'&&(+getComputedStyle(x).zIndex||0)>=130)?'134':'';}catch(e){}$('team').hidden=false;$('usIss').hidden=true;tmTabSet(tab||'link');}
function closeTeam(){$('team').hidden=true;$('team').style.zIndex='';fillRev();if(!$('dash').hidden)renderDash();else if(!$('entry').hidden)renderEntry();else refresh();}
function initTeam(){
  $('dsClose').addEventListener('click',()=>{closeDash();histPush('');});$('dsEntry').addEventListener('click',()=>{if(POP&&popNo('entry')){popMain('entry');return;}$('dash').hidden=true;tipHide();openEntry();histPush('');});
  $('dsTab').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>dsTabSet(b.dataset.v)));
  ['dsSpan','dsStn','dsCat','dsGrp'].forEach(id=>$(id).addEventListener('change',()=>{if(id==='dsGrp')ds.sort=null;renderDash();}));
  ['dsFrom','dsTo'].forEach(id=>$(id).addEventListener('change',()=>{$('dsSpan').value='';renderDash();}));
  $('dsCopy').addEventListener('click',()=>{const C=ds.cols,rows=[ds.tot].concat(ds.sorted||[]),txt=[['구분'].concat(C.map(c=>c[1])).join('\t')].concat(rows.map(r=>[r.k].concat(C.map(c=>{const v=c[2](r);return v==null?'':c[0]==='rev'||c[0]==='trev'?(v/1e6).toFixed(1):Math.round(v*10)/10;})).join('\t'))).join('\n');
    clip(txt).then(()=>{$('dsMsg').textContent=`${rows.length}줄을 복사했습니다. 엑셀에 붙여넣으세요.`;}).catch(()=>{$('dsMsg').textContent='이 화면에서는 복사 기능을 사용할 수 없습니다. PC에 저장한 프로그램 파일로 열어 주세요.';});});
  ['tgStn','tgItem','tgYm'].forEach(id=>$(id).addEventListener('change',renderTgt));
  $('tgTbl').addEventListener('change',e=>{const t=e.target;if(!t.dataset.rk)return;const item=$('tgItem').value,p=t.dataset.rk.split('–');if(!canEdit(p[0],p[1])||!recCan('tgt')||(item==='rev'&&!recRevW('tgt')))return;const v=t.value===''?null:Math.max(0,+t.value);setTgt(t.dataset.rk,t.dataset.ym,{[item]:v==null?null:item==='rev'?Math.round(v*1e6):v});t.classList.toggle('has',t.value!=='');dirty();$('tgMsg').textContent=`저장됨 · 입력 칸 ${$('tgTbl').querySelectorAll('input.has').length}개 · 단위 ${item==='lf'?'%':item==='pax'?'명':'백만원'}`;});
  window.addEventListener('resize',()=>{if(!$('dash').hidden&&!$('dsMain').hidden){clearTimeout(ds.rt);ds.rt=setTimeout(renderDash,200);}});
  // 팀 공유 · 사용자
  $('teamBtn').addEventListener('click',()=>{if(!$('team').hidden){const L=ovOpen(1);if(L[L.length-1]===$('team')){closeTeam();return;}try{if(!$('help').hidden)helpHide();}catch(e){}return;}openTeam();});   /* 3.45.3: 설정 창이 도움말에 가려 있을 때는 닫지 않고 도움말을 걷어 설정 창을 보여 줌 */$('enWho').addEventListener('click',()=>openTeam());$('tmClose').addEventListener('click',closeTeam);
  $('tmTab').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>tmTabSet(b.dataset.v)));
  if(!canDir()){$('hbPick').disabled=true;$('hbMsg').textContent='이 화면(또는 브라우저)에서는 공유 폴더를 사용할 수 없습니다. PC에 저장한 프로그램 파일을 크롬이나 엣지로 열어 주세요. 그동안은 「예약 입력 → 엑셀 · 파일 · 집계」의 「파일로 주고받기」를 사용할 수 있습니다.';}
  $('hbPick').addEventListener('click',async()=>{if(!u().me||(lgHasAcc()&&!loggedIn())){if(lgHasAcc()){teamUI('먼저 로그인해 주세요.',1);return;}return lgFromHub(true);}try{const h=await window.showDirectoryPicker({mode:'readwrite',id:'twhub'});await hubLink(h);}catch(e){if(e&&e.name!=='AbortError')teamUI('폴더를 열지 못했습니다. 쓰기 권한이 있는 폴더인지 확인해 주세요.',1);}});
  $('hbRe').addEventListener('click',async()=>{try{const h=await Store.get('hubH');if(!h)throw 0;if((await h.requestPermission({mode:'readwrite'}))!=='granted')throw 0;$('hbRe').hidden=true;await hubLink(h);}catch(e){$('hbRe').hidden=true;teamUI('다시 연결하지 못했습니다. 「공유 폴더 선택」으로 폴더를 다시 선택해 주세요.',1);}});
  $('hbOff').addEventListener('click',async()=>{try{await hub.removeEntry('접속_'+safeNm(u().me)+'_'+u().dev+'.json');}catch(e){}hub=null;hubGen++;hubAgain=false;HS.online=[];try{await Store.set('hubH',null);}catch(e){}teamUI('공유 폴더 연결을 끊었습니다. 지금까지 받은 자료는 이 컴퓨터에 남아 있습니다.');});
  $('hbNow').addEventListener('click',hubSync);
  $('msAuto').addEventListener('change',e=>{u().autoMaster=e.target.checked?1:0;dirty();if(e.target.checked)hubSync();});
  $('msGet').addEventListener('click',()=>{if(HS.master){masterIn(HS.master);dirty();teamUI();}});
  arm($('msPub'),async()=>{if(!hub||myRole()!=='A')return;try{const m=masterData();await hubWrite('_기준스케줄.json',m);DB.masterV=m.v;DB.masterBy=m.by;HS.master=m;dirty();teamUI();$('msMsg').textContent='내 스케줄 · 기재를 팀 기준으로 등록했습니다. 다른 사람 프로그램에는 다음 동기화 때 반영됩니다.';}catch(e){$('msMsg').textContent='올리지 못했습니다. 공유 폴더 연결을 확인해 주세요.';}});
  const usJobSync=()=>{const w=$('usJobW');if(!w)return;w.hidden=!(typeof lgSrv==='function'&&lgSrv());const j=$('usJob').value,cr=j==='fc'||j==='cc';$('usRankW').hidden=!cr;$('usBaseW').hidden=!cr;const R=j==='fc'?[['CAP','기장(CAP)'],['FO','부기장(FO)']]:[['CC','객실승무원(CC)'],['PUR','사무장(PUR)']];if(cr&&$('usRank').dataset.j!==j){$('usRank').innerHTML=R.map(x=>`<option value="${x[0]}">${x[1]}</option>`).join('');$('usRank').dataset.j=j;}};   /* 3.139.0 사용자 등록에서 직군 · 등급 · 기지 — 인사 카드 · 승무원 명부를 함께 */
  window.usJobSync=usJobSync;if($('usJob'))$('usJob').addEventListener('change',usJobSync);setTimeout(usJobSync,0);
  const usClear=()=>{usEdit=null;USD.hq='';$('usLid').value='';$('usLidW').hidden=false;$('usEditing').textContent='';$('usNm').value='';$('usDept').value='';$('usStn').value='';$('usRev').checked=false;$('usRole').value='E';pgSet('usPg',null);if($('usJob')){$('usJob').value='gen';$('usBase').value='ICN';usJobSync();}};
  $('usNew').addEventListener('click',()=>{usClear();$('usMsg').textContent='';$('usIss').hidden=true;renderUsers();});
  $('usExp').addEventListener('click',()=>{$('usMsg').textContent=lgExport()?'계정 파일을 다운로드했습니다. 팀 공유 폴더를 사용하지 않는 사람은 로그인 화면의 「계정 정보 받기 → 계정 파일 불러오기」로 이 파일을 불러옵니다. 비밀번호는 암호화된 값만 들어 있습니다.':'이 화면에서는 파일을 다운로드할 수 없습니다.';});
  $('gpSave').addEventListener('click',()=>{const A=DB.adm;if(myRole()!=='A')return;const v=pgGet('gpPg');if(v===''){$('gpMsg').textContent='화면을 하나 이상 선택해 주세요.';return;}if(v===undefined)delete A.gp;else A.gp=v;A.u=Date.now();dirty();renderTeam();$('gpMsg').textContent='저장했습니다. 등록된 이름으로 로그인하지 않은 사람에게는 선택한 화면만 표시됩니다.';});
  $('usSave').addEventListener('click',async()=>{if(typeof lgSrv==='function'&&lgSrv()){   /* 3.50.0: 서버 계정 발급 · 수정 */
      const m=$('usMsg'),nm=$('usNm').value.trim(),dept=$('usDept').value.trim(),role=$('usRole').value,pg=pgGet('usPg');if(!usSrvAdm())return;if(!nm){m.textContent='이름을 입력해 주세요.';return;}{const o=usEdit?(US.rows||[]).find(y=>y.id===usEdit):null,same=!!o&&(o.dept||'')===dept;   /* W539-02: 수정 때 부서를 그대로 두면 옛 부서도 저장, 비우기는 수정 때만(소속 해제) */
        if(usDpOn()&&!dept&&!o){m.textContent='부서를 조직도에서 선택해 주세요.';return;}if(usDpOn()&&dept&&!same&&!GS.depts.some(d=>d.nm===dept)){m.textContent=`부서 「${dept}」는 조직도에 없습니다. 조직도의 부서를 선택해 주세요.`;return;}}if(role!=='A'&&pg===''){m.textContent='사용 화면을 하나 이상 선택해 주세요.';return;}
      const body={nm,dept,role,stn:$('usStn').value.toUpperCase().split(/[^A-Z]+/).filter(Boolean).join(','),rev:$('usRev').checked?1:0,pg:role==='A'||pg===undefined?'':pg},b=$('usSave');b.disabled=true;
      try{if(usEdit){{const o=(US.rows||[]).find(y=>y.id===usEdit)||{},jb=$('usJob')?$('usJob').value:'',cr=jb==='fc'||jb==='cc',rk=cr?$('usRank').value:'',bs=cr?$('usBase').value.trim().toUpperCase():'';   /* 3.140.0 이미 있는 계정의 직군 · 등급 · 기지 — 바뀐 때만 보냄 */
          if(cr&&(!rk||!/^[A-Z]{3,4}$/.test(bs))&&(jb!==o.job||rk!==(o.rank||'')||bs!==(o.jbase||''))){m.textContent='등급과 기지를 확인해 주세요.';return;}
          if(jb&&(jb!==(o.job||'gen')||(cr&&(rk!==(o.rank||'')||bs!==(o.jbase||''))))){body.job=jb;if(cr){body.rank=rk;body.base=bs;}}}const r=await gApi('POST',`admin/users/${gE(usEdit)}`,body);
          if(!r.ok){
            const conflict='새 직군이나 등급과 맞지 않는 진행 중 또는 예정 근무를 먼저 조정해 주세요.';
            m.textContent=r.err===conflict?tL(conflict,'Adjust current or upcoming duties that conflict with the new job or rank first.'):(r.err||'저장하지 못했습니다.');
            if(r.status===409)requestAnimationFrame(()=>{
              if(!m.isConnected||!m.getClientRects().length)return;
              const rect=m.getBoundingClientRect();
              if(rect.top<0||rect.bottom>innerHeight-8)m.scrollIntoView({block:'center',inline:'nearest'});
            });
            return;
          }
          const x=(US.rows||[]).find(y=>y.id===usEdit)||{};usClear();US.rows=null;renderUsers();$('usIss').hidden=true;m.textContent=i18nMsgL(`${x.lid||''} 「${nm}」 저장됨 (${ROLE[role]}).`);}
        else{const lid=$('usLid').value.trim();if(lid&&!/^[A-Za-z0-9._-]{1,30}$/.test(lid)){m.textContent='로그인 ID는 영문 · 숫자 · . _ - 30자까지입니다.';return;}const jb=$('usJob')?$('usJob').value:'';if(jb&&jb!=='gen'){body.job=jb;if(jb==='fc'||jb==='cc'){body.rank=$('usRank').value;body.base=$('usBase').value.trim().toUpperCase();}}const r=await gApi('POST','admin/users',Object.assign(lid?{lid}:{auto:1},body));   /* 3.101.2 로그인 ID 직접 지정(비우면 SD 번호 자동) */   /* 3.50.1(W500-02): 다음 SD 번호는 서버가 정함(지운 계정의 번호도 건너뜀) */
          if(!r.ok){m.textContent=r.err||'발급하지 못했습니다.';return;}usClear();US.rows=null;renderUsers();usIssued({nm,dept,lid:r.lid},r.tmp,'ID를 발급했습니다');m.textContent='';}}
      finally{b.disabled=false;}return;}
    const A=DB.adm,m=$('usMsg'),nm=$('usNm').value.trim(),dept=$('usDept').value.trim(),first=!A.on,role=first?'A':$('usRole').value;if(myRole()!=='A')return;if(!nm){m.textContent='이름을 입력해 주세요.';return;}if(role!=='A'&&pgGet('usPg')===''){m.textContent='사용 화면을 하나 이상 선택해 주세요.';return;}
    if(Object.values(A.users).some(x=>!x.del&&x.nm===nm&&x.id!==usEdit)){m.textContent='같은 이름이 이미 있습니다. 입력 기록에 이름이 남으므로 구분되도록 입력해 주세요(예: 김민수(영업)).';return;}
    const old=usEdit&&A.users[usEdit],id=old?old.id:lgNewId();if(old&&old.role==='A'&&role!=='A'&&Object.values(A.users).filter(x=>!x.del&&x.role==='A').length<=1){m.textContent='관리자가 한 명뿐이라 권한을 변경할 수 없습니다.';return;}
    const x=A.users[id]=Object.assign(old||{},{id,lid:(old&&old.lid)||lgNextLid(),nm,dept,role,stn:$('usStn').value.toUpperCase().split(/[^A-Z]+/).filter(Boolean).join(', '),rev:$('usRev').checked?1:0,pg:pgGet('usPg'),u:Date.now()});delete x.auto;x.ed=1;
    let pw=null,rc=null;if(!old){pw=lgGenPw();x.pin=await pinHash(id,pw);x.tmp=1;if(role==='A'){rc=lgGenRc();x.rc=await lgRcHash(x,rc);}}
    if(first){A.on=1;A.u=Date.now();u().uid=id;u().me=nm;u().pin=x.pin;AUTH.ok=true;meBtnSet();}if(old&&old.id===u().uid){u().me=nm;meBtnSet();}usClear();dirty();saveNow();renderTeam();
    if(typeof audLog==='function')audLog(old?'perm':'issue',x,old?`계정 수정 — 권한 ${ROLE[role]} · 담당 ${x.stn||'전체'} · 매출 ${x.rev?'보기':'숨김'} · 화면 ${x.pg==null||x.pg===''?'전체':x.pg.split(',').length+'개'}`:`ID 발급 — ${ROLE[role]}`);
    if(pw){usIssued(x,pw,first?'관리자 계정을 발급했습니다':'ID를 발급했습니다',rc,first);m.textContent='';}else{$('usIss').hidden=true;m.textContent=i18nMsgL(`${x.lid} 「${nm}」 저장됨 (${ROLE[role]}).`);}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)hubSync();});
  setInterval(hubSync,20000);
}
async function startTeam(){
  if(!u().dev)u().dev=Math.random().toString(36).slice(2,6).padEnd(4,'0');fillRev();
  try{const h=storeMode==='idb'&&canDir()?await Store.get('hubH'):null;if(h&&h.queryPermission){if((await h.queryPermission({mode:'readwrite'}))==='granted')await hubLink(h);else{$('hbRe').hidden=false;teamUI(`공유 폴더(${h.name||''})가 연결되어 있었습니다. 「공유 폴더 재연결」을 눌러 주세요.`,1);return;}}}catch(e){}
  teamUI();
}

/* 3.80.2: 사용자 등록 · 수정의 부서 — 서버 조직도(GS.depts)에서 본부 → 부서 칩으로 고름(조직도가 있으면 직접 입력 안 됨) */
const USD={hq:''};
const usDpOn=()=>typeof lgSrv==='function'&&lgSrv()&&typeof GS!=='undefined'&&(GS.depts||[]).length>0;
function usDpDraw(){const w=$('usDpW'),inp=$('usDept');if(!w||!inp)return;const on=usDpOn();w.hidden=!on;inp.readOnly=on;inp.placeholder=on?'아래에서 선택':'예: 영업부';if(!on)return;
  const D=GS.depts,hk=d=>d.hq||d.nm,H=[...new Set(D.map(hk))],cur=inp.value.trim(),dis=inp.disabled;
  if(!USD.hq&&cur)USD.hq=orgHqOf(cur);const hq=H.includes(USD.hq)?USD.hq:(H.length===1?H[0]:''),P=hq?D.filter(d=>hk(d)===hq).map(d=>d.nm).sort((a,b)=>a===hq?-1:b===hq?1:0):[];
  const chip=(t,v,on)=>`<button type="button" class="wkpick sm" data-usd="${t}" data-v="${esc(v)}" aria-pressed="${on}"${dis?' disabled':''}>${esc(v)}</button>`;
  w.innerHTML=`<div class="msg">부서는 조직도에서 선택합니다 — 본부를 누른 뒤 부서를 선택하세요.</div><div class="wkchips">${H.map(h=>chip('h',h,h===hq)).join('')}</div>${P.length?`<div class="wkchips">${P.map(d=>chip('d',d,d===cur)).join('')}</div>`:''}${cur?`<div class="wkchips"><button type="button" class="btn sm" data-usd="x" data-v=""${dis?' disabled':''}>부서 비우기</button></div>`:''}${cur&&!D.some(d=>d.nm===cur)?`<div class="msg stw">지금 부서 「${esc(cur)}」는 조직도에 없습니다. 조직도의 부서를 선택해 주세요.</div>`:''}`;}
document.addEventListener('click',e=>{const b=e.target.closest('[data-usd]');if(!b||!b.closest('#usDpW')||b.disabled)return;const t=b.dataset.usd;if(t==='h'){USD.hq=b.dataset.v;}else if(t==='d'){$('usDept').value=b.dataset.v;USD.hq=orgHqOf(b.dataset.v);}else if(t==='x'){$('usDept').value='';}usDpDraw();});
