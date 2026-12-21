/* ══════════ 3.143.0 D3 운항 → 실시간 운항 「자사기 위치」 ══════════
   스케줄상 지금 비행 중인 자사 편(바차트)을 공개 ADS-B(adsb.lol, 키 없음)에서 찾음: 배정된 기재는 등록부호, 없으면 ICAO 호출부호(항공사 코드 + 편 번호).
   서버(adsb)가 한 번에 30대까지 대신 조회하고 30초 캐시. 1분 자동 갱신은 이 화면을 보고 있을 때만 */
const ADS={busy:0,rows:null,at:0,err:'',T:0};
const ADS_ICAO={TW:'TWB','7C':'JJA',LJ:'JNA',BX:'ABL',RS:'ASV',ZE:'ESR',KE:'KAL',OZ:'AAR',YP:'APZ',RF:'EOK',VL:'VLA'};
function adsCs(fn){const m=/^([A-Z0-9]{2})(\d{1,4})[A-Z]?$/.exec(String(fn||'').toUpperCase());if(!m)return '';const p=ADS_ICAO[m[1]];return p?p+String(+m[2]):'';}
function adsAir(){const now=Math.floor(Date.now()/60000);return genLegs(now-1440,now+60).filter(l=>!l.cnl&&l.kind!=='F'&&l.dep<=now&&l.arr>=now&&!(lvMode()&&LV.recs[l.id]&&LV.recs[l.id].st==='CNL')).sort((a,b)=>a.dep-b.dep).slice(0,30);}
async function adsLoad(){if(ADS.busy)return;const m=$('lvPosMsg');
  if(window.SD_DEMO){ADS.err='시연에서는 실제 위치를 받지 않습니다.';adsDraw();return;}
  if(!(typeof lgSrv==='function'&&lgSrv())){ADS.err='서버에 연결된 사이트에서 씁니다.';adsDraw();return;}
  const L=adsAir();if(!L.length){ADS.rows=[];ADS.err='';ADS.at=Date.now();adsDraw();return;}
  const reg=[],cs=[],Q=L.map(l=>{const t=String(l.tail||'').toUpperCase().replace(/\s+/g,'');if(/^[A-Z0-9-]{3,10}$/.test(t)){reg.push(t);return {l,k:'r',q:t};}const c=adsCs(l.fn);if(c){cs.push(c);return {l,k:'c',q:c};}return {l,k:'',q:''};});
  ADS.busy=1;if(m)m.textContent='불러오는 중…';
  try{const r=await gApi('GET',`adsb?q=${encodeURIComponent([...new Set(reg)].join(','))}&c=${encodeURIComponent([...new Set(cs)].join(','))}`);
    if(!r.ok){ADS.err=r.err||'위치를 받지 못했습니다.';}else{const M={};(r.ac||[]).forEach(a=>{M[a.k+':'+a.q]=a;});ADS.rows=Q.map(x=>Object.assign({},x,{a:x.k?M[x.k+':'+x.q]||{none:1}:{none:1,nokey:1}}));ADS.err='';ADS.at=Date.now();}}
  catch(e){ADS.err='위치를 받지 못했습니다.';}finally{ADS.busy=0;}adsDraw();}
/* 3.143.1 세계 지도: 노선망의 육지 자료(GEO.land)로 평면 세계 지도(태평양 가운데)를 그리고, 받은 위치는 꽉 찬 비행기, 받지 못한 편은 스케줄로 계산한 예상 위치(빈 비행기)로 표시 */
const D2Ra=Math.PI/180;
function adsGc(f,t,x){const [a1,o1]=f.map(v=>v*D2Ra),[a2,o2]=t.map(v=>v*D2Ra),d=2*Math.asin(Math.sqrt(Math.sin((a2-a1)/2)**2+Math.cos(a1)*Math.cos(a2)*Math.sin((o2-o1)/2)**2));
  if(!d)return [f[0],f[1]];const A=Math.sin((1-x)*d)/Math.sin(d),B=Math.sin(x*d)/Math.sin(d),X=A*Math.cos(a1)*Math.cos(o1)+B*Math.cos(a2)*Math.cos(o2),Y=A*Math.cos(a1)*Math.sin(o1)+B*Math.cos(a2)*Math.sin(o2),Z=A*Math.sin(a1)+B*Math.sin(a2);
  return [Math.atan2(Z,Math.hypot(X,Y))/D2Ra,Math.atan2(Y,X)/D2Ra];}
function adsEst(l){const f=aptLL(l.from),t=aptLL(l.to);if(!f||!t)return null;const now=Date.now()/60000,x=Math.min(1,Math.max(0,(now-l.dep)/Math.max(1,l.arr-l.dep))),p=adsGc(f,t,x),q=adsGc(f,t,Math.min(1,x+.01));
  const trk=Math.round((Math.atan2(Math.sin((q[1]-p[1])*D2Ra)*Math.cos(q[0]*D2Ra),Math.cos(p[0]*D2Ra)*Math.sin(q[0]*D2Ra)-Math.sin(p[0]*D2Ra)*Math.cos(q[0]*D2Ra)*Math.cos((q[1]-p[1])*D2Ra))/D2Ra+360)%360);
  return {est:1,lat:p[0],lon:p[1],trk};}
function adsList(){
  const prev=new Map((ADS.err?[]:ADS.rows||[]).map(r=>[r.l.id,r]));
  return adsAir().map(l=>{
    const r=prev.get(l.id),a=r&&r.l.tail===l.tail&&r.l.fn===l.fn?r.a:{none:1,sch:1};
    return {l,a,p:a.none?adsEst(l):a};
  });
}
function adsDraw(){const tb=$('lvPosTbl'),mp=$('lvPosMap'),m=$('lvPosMsg');if(!tb||!mp)return;
  const S=adsList();
  if(m)m.textContent=ADS.err||(ADS.rows?`${S.filter(x=>!x.a.none).length} / ${S.length}대 수신 · ${new Date(ADS.at).toTimeString().slice(0,5)} 기준`:'');
  if(!S.length){tb.innerHTML='<tr><td class="c">지금 스케줄상 비행 중인 편이 없습니다.</td></tr>';mp.innerHTML=adsMap([]);return;}
  const hm2=(mi,ap)=>hm(mi,sOff(ap,mi)).replace(/^(\d\d)(\d\d)$/,'$1:$2');
  tb.innerHTML='<tr><th>편명</th><th>등록부호</th><th>구간</th><th>계획(현지)</th><th>상태</th><th>고도(ft)</th><th>속도(kt)</th><th>방향</th><th>위치</th><th>마지막 수신</th></tr>'+S.map(({l,a,p})=>{const ok=!a.none;
    return `<tr><td class="c mono"><b>${esc(l.fn)}</b></td><td class="c mono">${esc(l.tail||'–')}${ok&&a.r&&l.tail&&a.r!==l.tail?` <small class="ngc" title="수신한 등록부호">${esc(a.r)}</small>`:''}</td><td class="c mono">${esc(l.from)}–${esc(l.to)}</td><td class="c mono nw">${hm2(l.dep,l.from)} → ${hm2(l.arr,l.to)}</td>
      <td class="c">${ok?(a.gnd?'<span class="msg">지상</span>':'<span class="okc">수신 중</span>'):a.sch?'<span class="msg">예상 위치</span>':a.nokey?'<span class="msg">찾을 값 없음 · 예상 위치</span>':'<span class="msg">수신 없음 · 예상 위치</span>'}</td><td class="c mono">${ok&&!a.gnd?a.alt.toLocaleString():'–'}</td><td class="c mono">${ok?a.gs:'–'}</td><td class="c mono">${ok?a.trk+'°':'–'}</td><td class="c mono nw">${p?p.lat.toFixed(2)+', '+p.lon.toFixed(2):'–'}</td><td class="c mono">${ok?a.seen+'초 전':'–'}</td></tr>`;}).join('');
  mp.innerHTML=adsMap(S);}
/* 평면 지도 — v: w(세계, 경도 −25 ~ 335) · r(운항 지역: 지금 비행 중인 편과 그 공항을 감싸는 범위) */
let _adsLand=null;const _adsPath={};
function adsMap(S){if(typeof GEO==='undefined'||!GEO.land)return '';if(!_adsLand)_adsLand=ntDec(GEO.land).map(o=>{const L=o.L;let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<L.length;i+=2){if(i){while(L[i]-L[i-2]>180)L[i]-=360;while(L[i]-L[i-2]<-180)L[i]+=360;}
    a=Math.min(a,L[i]);b=Math.max(b,L[i]);c=Math.min(c,L[i+1]);d=Math.max(d,L[i+1]);}return {L,a,b,c,d};});
  const W=1000,aps=new Set(),pts=[],routes=[];
  for(const {l,p} of S){
    const f=aptLL(l.from),t=aptLL(l.to);
    if(p)pts.push([p.lat,p.lon]);
    if(f){aps.add(l.from);pts.push(f);}
    if(t){aps.add(l.to);pts.push(t);}
    if(f&&t){const r=Array.from({length:25},(_,i)=>adsGc(f,t,i/24));routes.push(r);pts.push(...r);}
  }
  const v=ADS.v==='w'||!pts.length?'w':'r';
  let L0=-25,L1=335,B0=-56,B1=85;
  const wrap=x=>x+360*Math.round(((L0+L1)/2-x)/360);
  if(v==='r'){
    // 가장 큰 빈 경도 구간을 제외하고 대권 경로의 극점까지 포함한다.
    const xs=pts.map(p=>(p[1]+360)%360).sort((a,b)=>a-b);
    let gap=-1;
    xs.forEach((x,i)=>{const next=xs[i+1]??xs[0]+360;if(next-x>gap){gap=next-x;L0=next%360;}});
    if(L0>180)L0-=360;
    L1=L0+360-gap;
    B0=Math.min(...pts.map(p=>p[0]));B1=Math.max(...pts.map(p=>p[0]));
    const mx=Math.min(gap/2,Math.max(4,(L1-L0)*.12)),my=Math.max(3,(B1-B0)*.15);
    L0-=mx;L1+=mx;B0=Math.max(-90,B0-my);B1=Math.min(90,B1+my);
  }
  const cs=v==='w'?1:Math.cos((B0+B1)/2*D2Ra);let k=W/((L1-L0)*cs),H=(B1-B0)*k;
  if(H<300){const e=(300/k-(B1-B0))/2;B0-=e;B1+=e;H=300;}else if(H>520){const e=((B1-B0)*W/(520*cs)-(L1-L0))/2;L0-=e;L1+=e;k=W/((L1-L0)*cs);H=(B1-B0)*k;}
  const X=lo=>(lo-L0)*k*cs,Y=la=>(B1-la)*k,f1=n=>n.toFixed(1),key=[v,L0,L1,B0,B1].map(n=>typeof n==='number'?n.toFixed(2):n).join();
  if(!_adsPath[key]){let d='';for(const o of _adsLand)for(const sh of [-720,-360,0,360,720]){if(o.b+sh<L0||o.a+sh>L1||o.d<B0||o.c>B1)continue;let px=-1e9,py=-1e9,n=0,s='';const L=o.L;
      for(let i=0;i<L.length;i+=2){const x=X(L[i]+sh),y=Y(L[i+1]);if(Math.abs(x-px)+Math.abs(y-py)<.8&&i<L.length-2)continue;s+=(n?'L':'M')+f1(x)+' '+f1(y);px=x;py=y;n++;}
      if(n>2)d+=s+'Z';}
    for(const kk in _adsPath)delete _adsPath[kk];_adsPath[key]=d;}
  const g=v==='w'?30:10;let grat='';for(let lo=Math.ceil(L0/g)*g;lo<=L1;lo+=g)grat+=`M${f1(X(lo))} 0V${f1(H)}`;for(let la=Math.ceil(B0/g)*g;la<=B1;la+=g)grat+=`M0 ${f1(Y(la))}H${W}`;
  const seg=routes.map(r=>{
    let s='',last,y0;
    for(const [lat,lon] of r){
      const lo=wrap(lon),y=Y(lat);
      if(last!=null&&Math.abs(lo-last)>180){
        const turn=last>lo?360:-360,edge=(L0+L1+turn)/2;
        const h=f1(y0+(y-y0)*(edge-last)/(lo+turn-last));
        s+='L'+f1(X(edge))+' '+h+'M'+f1(X(edge-turn))+' '+h;
      }
      s+=(s?'L':'M')+f1(X(lo))+' '+f1(y);last=lo;y0=y;
    }
    return `<path d="${s}" fill="none" stroke="#9db7e6" stroke-width="1.3" stroke-dasharray="5 4"/>`;}).join('');
  const box=[],put=(x,y,t,cl,ofs)=>{const w=t.length*(cl==='adsap'?7.5:8)+5,h=19;for(const [dx,dy,an] of ofs){const x0=an==='end'?x+dx-w:an==='middle'?x+dx-w/2:x+dx,y0=y+dy-h+5;
      if(x0<0||x0+w>W||y0<0||y0+h>H)continue;if(box.some(b=>x0<b[2]&&x0+w>b[0]&&y0<b[3]&&y0+h>b[1]))continue;box.push([x0,y0,x0+w,y0+h]);return `<text x="${f1(x+dx)}" y="${f1(y+dy)}"${an?` text-anchor="${an}"`:''} class="${cl}">${esc(t)}</text>`;}return '';};
  const P=S.filter(s=>s.p).map(s=>Object.assign({x:X(wrap(s.p.lon)),y:Y(s.p.lat)},s));for(const q of P)box.push([q.x-12,q.y-12,q.x+12,q.y+12]);
  const sz=v==='w'?.8:1.15,pl=P.map(({l,a,p,x,y})=>{const est=a.none;
    return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${p.trk||0}) scale(${sz})"><title>${esc(l.fn)} ${esc(l.from)}–${esc(l.to)}</title><path d="M0 -9 L2 -2 L9 2 L9 4 L2 2 L1.5 7 L4 9 L4 10 L0 9 L-4 10 L-4 9 L-1.5 7 L-2 2 L-9 4 L-9 2 L-2 -2 Z" fill="${est?'#fff':'#1d5fd6'}" stroke="#1d5fd6" stroke-width="${est?1.6:.6}"/></g>`;}).join('')
    +P.map(({l,x,y})=>put(x,y,l.fn,'adsfn',[[15,-6],[15,14],[-15,-6,'end'],[-15,14,'end']])).join('');
  const ap=[...aps].map(c=>{const p=aptLL(c);if(!p)return '';const x=X(wrap(p[1])),y=Y(p[0]);return `<circle cx="${f1(x)}" cy="${f1(y)}" r="3" fill="#fff" stroke="#5b6678" stroke-width="1.4"><title>${c}</title></circle>`+put(x,y,c,'adsap',[[0,15,'middle'],[0,-7,'middle'],[7,4],[-7,4,'end']]);}).join('');
  const btn=(c,t)=>`<button type="button" class="btn sm${v===c?' pri':''}" data-adsv="${c}">${t}</button>`;
  return `<div class="adsbar">${btn('w','세계 지도')}${S.length?btn('r','운항 지역 확대'):''}<span class="adslg"><i class="adsk on"></i>수신한 실제 위치 <i class="adsk"></i>스케줄로 계산한 예상 위치 <i class="adsk ln"></i>출발 → 도착 노선</span></div>
    <svg viewBox="0 0 ${W} ${f1(H)}" role="img" aria-label="자사기 위치 그림"><rect width="${W}" height="${f1(H)}" fill="#e8eff7"/><path d="${grat}" stroke="#d6e0ec" stroke-width=".7" fill="none"/><path d="${_adsPath[key]}" fill="#fff" stroke="#a9b7c8" stroke-width=".7" stroke-linejoin="round"/>${seg}${ap}${pl}</svg>`;}
document.addEventListener('click',e=>{const b=e.target.closest('[data-adsv]');if(b){ADS.v=b.dataset.adsv;adsDraw();}});
{const _lvR0=lvRender;lvRender=function(){const r=_lvR0.apply(this,arguments);try{adsDraw();}catch(e){}return r;};}
document.addEventListener('click',e=>{if(e.target.closest('#lvPosGo'))adsLoad();});
document.addEventListener('change',e=>{if(e.target.id!=='lvPosAuto')return;clearInterval(ADS.T);if(e.target.checked){adsLoad();ADS.T=setInterval(()=>{const pg=$('pLive');if(document.visibilityState==='visible'&&pg&&!pg.hidden)adsLoad();},60000);}});
