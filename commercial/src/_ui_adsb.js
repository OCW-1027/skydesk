/* ══════════ 3.143.0 D3 · 3.144.2 운항 → 실시간 운항 「자사기 위치」 ══════════
   편명(ICAO 호출부호 = 항공사 ICAO 코드 + 편 번호)으로만 찾음 — 바차트의 등록부호는 실제 기체와 맞지 않을 수 있어 쓰지 않음.
   서버(adsb)가 키가 있는 자료원을 먼저 조회하고 허용되는 경우 최대 30초 캐시. 「편명으로 찾기」에 넣은 편도 함께. 자동 갱신은 이 화면을 보고 있을 때만 */
const ADS={busy:0,rows:null,at:0,err:'',T:0,man:[],src:''};
const ADS_ICAO={TW:'TWB','7C':'JJA',LJ:'JNA',BX:'ABL',RS:'ASV',ZE:'ESR',KE:'KAL',OZ:'AAR',YP:'APZ',RF:'EOK','4V':'FGW',VL:'VLA',
  JL:'JAL',NH:'ANA',MM:'APJ',GK:'JJP',BC:'SKY',NU:'JTA',HD:'ADO','6J':'SNJ','7G':'SFJ',IJ:'SJO',CI:'CAL',BR:'EVA',JX:'SJX',IT:'TTW',CX:'CPA',UO:'HKE',HX:'CRK',
  CA:'CCA',MU:'CES',CZ:'CSN',HO:'DKH',SQ:'SIA',TR:'TGW',TG:'THA',FD:'AIQ',VN:'HVN',VJ:'VJC',QH:'BAV',PR:'PAL','5J':'CEB',MH:'MAS',AK:'AXM',GA:'GIA',
  QF:'QFA',NZ:'ANZ',UA:'UAL',DL:'DAL',AA:'AAL',AC:'ACA',AF:'AFR',KL:'KLM',LH:'DLH',BA:'BAW',EK:'UAE',QR:'QTR',EY:'ETD',TK:'THY',SU:'AFL',AY:'FIN'};
function adsCs(fn){const s=String(fn||'').toUpperCase().replace(/\s+/g,'');let m=/^([A-Z]{3})(\d{1,4})([A-Z]?)$/.exec(s);if(m)return m[1]+String(+m[2])+m[3];
  m=/^([A-Z0-9]{2})(\d{1,4})([A-Z]?)$/.exec(s);if(!m)return '';const p=ADS_ICAO[m[1]];return p?p+String(+m[2])+m[3]:'';}
/* 3.199.1 지금 떠 있을 편: 실시간 운항 자료가 있으면 실제 · 예상 시각으로 판정(아직 출발하지 않은 편 · 이미 도착한 편은 빼고, 늦어져 아직 비행 중인 편은 넣음).
   도착 시각을 넘긴 편은 180분까지 함께 조회하고, 비행 중인 위치를 받았을 때만 표시(ovr). 한 번에 조회할 수 있는 80편을 넘으면 최근에 출발한 편부터 */
function adsAir(){const now=Math.floor(Date.now()/60000),A=[],B=[];
  for(const l of genLegs(now-1620,now+60)){if(l.cnl||l.kind==='F')continue;const o=lvMode()?LV.recs[l.id]:null;
    if(o&&(o.st==='CNL'||o.ata!=null||o.atd==null&&o.etd!=null&&o.etd>now))continue;
    const p0=l.dep0??l.dep,p1=l.arr0??l.arr,T=lvTimes(l,o)||{dep:p0,arr:p1};if(T.dep>now||T.arr<now-180)continue;
    const x=Object.assign({},l,{dep:T.dep,arr:T.arr,pD:p0,pA:p1});if(T.arr>=now)A.push(x);else{x.ovr=1;B.push(x);}}
  const f=(a,b)=>b.dep-a.dep;return A.sort(f).concat(B.sort(f)).slice(0,80-ADS.man.length).sort((a,b)=>a.dep-b.dep);}
function adsManSet(){
  const v=($('lvPosQ')||{}).value||'',unique=new Map();
  const tokens=v.trim().toUpperCase().replace(/(^|[,\s])([A-Z]{3}|[A-Z0-9]{2})\s+(\d{1,4}[A-Z]?)(?=$|[,\s])/g,'$1$2$3');
  for(const fn of tokens.split(/[,\s]+/).filter(Boolean)){
    const cs=adsCs(fn),key=cs||'?'+fn;
    if(!unique.has(key))unique.set(key,{fn,cs});
    if(unique.size===10)break;
  }
  ADS.man=[...unique.values()];
  try{localStorage.sdAdsQ=ADS.man.map(x=>x.fn).join(', ');}catch(e){}
}
function adsIssue(r){
  const a=r.issues||[],out=[];
  if(a.includes('fr402'))out.push(tL('Flightradar24 결제 상태와 잔여 크레딧을 확인하세요(402).','Check Flightradar24 billing and remaining credits (402).'));
  if(a.includes('frAccess'))out.push(tL('Flightradar24 키와 접근 권한을 확인하세요.','Check the Flightradar24 key and access permissions.'));
  if(a.includes('alAccess'))out.push(tL('airplanes.live 키와 접근 권한을 확인하세요.','Check the airplanes.live key and access permissions.'));
  if(a.includes('alLimit'))out.push(tL('airplanes.live의 사용 한도에 도달했습니다.','The airplanes.live request limit was reached.'));
  if(a.includes('alWait'))out.push(tL('airplanes.live 조회를 잠시 중지했습니다.','Requests to airplanes.live are temporarily paused.'));
  if(a.includes('lolAccess'))out.push(tL('adsb.lol 키를 확인하세요.','Check the adsb.lol key.'));
  if(a.includes('lolLimit'))out.push(tL('adsb.lol의 사용 한도에 도달했습니다.','The adsb.lol request limit was reached.'));
  if(a.includes('lolWait'))out.push(tL('adsb.lol 조회를 잠시 중지했습니다.','Requests to adsb.lol are temporarily paused.'));
  return out.join(' ');
}
/* 3.195.0 F25 받는 사이의 위치: 마지막으로 받은 속도 · 방향으로 최대 5분까지 옮겨 그림(계산 위치). 지상 · 속도나 방향을 모르는 편은 받은 자리 그대로 */
function adsMv(a){
  if(!a||a.none||a.gnd||a.seen==null||a.trk==null||!(a.gs>40)||Math.abs(a.lat)>85)return a;
  const s=Math.max(0,Math.min(300,a.seen+(Date.now()-ADS.at)/1000)),d=a.gs*s/3600/60,la=a.lat+d*Math.cos(a.trk*D2Ra);
  return Object.assign({},a,{lat:la,lon:((a.lon+d*Math.sin(a.trk*D2Ra)/Math.cos(a.lat*D2Ra)+540)%360)-180});
}
async function adsLoad(){if(ADS.busy)return;const m=$('lvPosMsg');adsManSet();ADS.manRows=[];ADS.src='';ADS.note='';
  if(window.SD_DEMO){ADS.err=tL('시연에서는 실제 위치를 받지 않습니다(지도에는 스케줄로 계산한 예상 위치).','Live positions are not loaded in the demo (the map shows positions estimated from the schedule).');adsDraw();return;}
  if(!(typeof lgSrv==='function'&&lgSrv())){ADS.err=tL('서버에 연결된 사이트에서 사용합니다.','Available on a server-connected site.');adsDraw();return;}
  const L=adsAir(),cs=[...new Set(L.map(l=>adsCs(l.fn)).concat(ADS.man.map(x=>x.cs)).filter(Boolean))];
  if(!cs.length){ADS.rows=[];ADS.err=ADS.man.length?tL('편명을 인식할 수 없습니다. 예: KE001, OZ102, JL91 또는 KAL1','Flight numbers not recognised. e.g. KE001, OZ102, JL91 or KAL1'):'';ADS.at=Date.now();adsDraw();return;}
  ADS.busy=1;if(m)m.textContent=tL('불러오는 중…','Loading…');
  try{const r=await gApi('GET','adsb?c='+encodeURIComponent(cs.join(',')));
    if((r.issues||[]).includes('fr402'))ADS.hold=Date.now()+600000;
    else if(r.ok||!(ADS.hold>Date.now()))ADS.hold=0;   /* 3.145.1 GPT PK-02 권고: Flightradar24 결제 오류(402)가 나면 자동 갱신만 10분 쉼(직접 「위치 불러오기」는 그대로) */
    if(!r.ok){
      if(!r.lim)ADS.err=tL(r.err||'위치를 받지 못했습니다.','Could not load positions. Please try again.');
      else {
        const reason=!r.paid?tL('위치 자료 키가 없고 무료 자료원에서 위치를 받지 못했습니다.','No position-data key is configured and the free feeds are unavailable.'):
          adsIssue(r)||tL('위치 자료를 받지 못했습니다. 잠시 후 다시 불러오세요.','Live positions are unavailable. Please try again later.');
        ADS.err=reason+' '+tL('지도에는 스케줄로 계산한 예상 위치를 표시합니다.','The map shows positions estimated from the schedule.');
      }
    }
    else{const M={};(r.ac||[]).forEach(a=>{M[a.q]=a;});ADS.rows=L.map(l=>{const q=adsCs(l.fn);return {l,k:'c',q,a:q?M[q]||{none:1}:{none:1,nokey:1}};});
      ADS.manRows=ADS.man.map(x=>({l:{id:'M:'+x.fn,fn:x.fn,from:'',to:'',man:1},k:'c',q:x.cs,a:x.cs?M[x.cs]||{none:1}:{none:1,nokey:1}}));ADS.src=r.src||'';ADS.err='';ADS.at=Date.now();ADS.next=r.ttl>0?ADS.at+Math.min(600,r.ttl)*1000:0;
      if(r.partial)ADS.note=[tL('일부 편 조회 실패','Some lookups failed'),adsIssue(r)].filter(Boolean).join(' · ');}
    if(ADS.hold){
      if(r.ok&&!r.partial)ADS.note=adsIssue(r);
      const n=Math.ceil((ADS.hold-Date.now())/60000);
      const w=tL(`자동 갱신은 ${n}분 뒤에 다시 시도합니다.`,`Auto refresh will retry in ${n} minute${n===1?'':'s'}.`);if(ADS.err)ADS.err+=' '+w;else ADS.note=[ADS.note,w].filter(Boolean).join(' · ');}}
  catch(e){ADS.err=tL('위치를 받지 못했습니다.','Could not load positions.');}finally{ADS.busy=0;}adsDraw();}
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
  const flights=adsAir(),scheduled=new Set(flights.map(l=>adsCs(l.fn)).filter(Boolean));
  return flights.map(l=>{
    const r=prev.get(l.id),a=r&&r.l.tail===l.tail&&r.l.fn===l.fn?r.a:!adsCs(l.fn)?{none:1,nokey:1}:{none:1,sch:1};
    return {l,a,p:a.none?adsEst(l):a};
  }).filter(x=>!x.l.ovr||!x.a.none&&!x.a.gnd).concat(ADS.err?[]:(ADS.manRows||[]).filter(r=>!scheduled.has(r.q)).map(r=>Object.assign({},r,{p:r.a.none?null:r.a})));
}
function adsDraw(){const tb=$('lvPosTbl'),mp=$('lvPosMap'),m=$('lvPosMsg');if(!tb||!mp)return;
  const S=adsList();
  if(m)m.textContent=ADS.err||(ADS.rows?tL(`${S.filter(x=>!x.a.none).length} / ${S.length}편 수신 · ${new Date(ADS.at).toTimeString().slice(0,5)} 기준${ADS.src?' · 자료 '+ADS.src:''}`,`${S.filter(x=>!x.a.none).length} / ${S.length} flights received · as of ${new Date(ADS.at).toTimeString().slice(0,5)}${ADS.src?' · source '+(ADS.src==='fake (시험)'?'test feed':ADS.src):''}`):'');
  {const n=ADS.err||!ADS.rows?0:S.filter(x=>x.a.none&&!x.l.man&&!x.a.sch).length;if(m&&n)m.textContent+=' · '+tL(`수신되지 않은 ${n}편은 예상 위치로 표시(바다 위 · 수신기가 적은 지역에서는 받을 수 없음)`,`${n} not received, shown at estimated positions (no coverage over the sea or where receivers are few)`);}
  if(m&&!ADS.err&&ADS.note)m.textContent+=' · '+ADS.note;
  if(!S.length){tb.innerHTML='<tr><td class="c">지금 스케줄상 비행 중인 편이 없습니다.</td></tr>';mp.innerHTML=adsMap([]);return;}
  const hm2=(mi,ap)=>hm(mi,sOff(ap,mi)).replace(/^(\d\d)(\d\d)$/,'$1:$2');
  tb.innerHTML='<tr><th>편명</th><th>등록부호</th><th>구간</th><th>계획(현지)</th><th>상태</th><th>고도(ft)</th><th>속도(kt)</th><th>방향</th><th>위치</th><th>마지막 수신</th></tr>'+S.map(({l,a,p})=>{const ok=!a.none;
    return `<tr><td class="c mono"><b>${esc(l.fn)}</b></td><td class="c mono">${esc(l.tail||(!a.none&&a.r)||'–')}${ok&&a.r&&l.tail&&a.r!==l.tail?` <small class="ngc" title="${tL('수신한 등록부호','Received registration')}">${esc(a.r)}</small>`:''}</td><td class="c mono">${l.man?tL('직접 찾기','Lookup'):esc(l.from)+'–'+esc(l.to)}</td><td class="c mono nw">${l.man?'–':hm2(l.pD??l.dep,l.from)+' → '+hm2(l.pA??l.arr,l.to)}</td>
      <td class="c">${ok?(a.gnd?'<span class="msg">지상</span>':'<span class="okc">수신 중</span>'):a.unavailable?`<span class="msg">${l.man||!p?tL('조회 실패','Lookup failed'):tL('조회 실패 · 예상 위치','Lookup failed · Estimated position')}</span>`:l.man?`<span class="msg">${a.nokey?tL('찾을 값 없음','Unknown identifier'):tL('수신 없음','No signal')}</span>`:a.sch?'<span class="msg">예상 위치</span>':a.nokey?'<span class="msg">찾을 값 없음 · 예상 위치</span>':'<span class="msg">수신 없음 · 예상 위치</span>'}</td><td class="c mono">${ok&&!a.gnd&&a.alt!=null?a.alt.toLocaleString():'–'}</td><td class="c mono">${ok&&a.gs!=null?a.gs:'–'}</td><td class="c mono">${ok&&a.trk!=null?a.trk+'°':'–'}</td><td class="c mono nw">${p?p.lat.toFixed(2)+', '+p.lon.toFixed(2):'–'}</td><td class="c mono">${ok&&a.seen!=null?tL(a.seen+'초 전',a.seen+' s ago'):'–'}</td></tr>`;}).join('');
  mp.innerHTML=adsMap(S);}
/* 평면 지도 — v: w(세계, 경도 −25 ~ 335) · r(운항 지역: 지금 비행 중인 편과 그 공항을 감싸는 범위) */
let _adsLand=null;const _adsPath={},ADS_H=460;
function adsMap(S){ADS.S=S;if(typeof GEO==='undefined'||!GEO.land)return '';if(!_adsLand)_adsLand=ntDec(GEO.land).map(o=>{const L=o.L;let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<L.length;i+=2){if(i){while(L[i]-L[i-2]>180)L[i]-=360;while(L[i]-L[i-2]<-180)L[i]+=360;}
    a=Math.min(a,L[i]);b=Math.max(b,L[i]);c=Math.min(c,L[i+1]);d=Math.max(d,L[i+1]);}return {L,a,b,c,d};});
  const W=1000,aps=new Set(),pts=[],routes=[];
  for(const {l,p} of S){
    const f=aptLL(l.from),t=aptLL(l.to);
    if(p)pts.push([p.lat,p.lon]);
    if(f){aps.add(l.from);pts.push(f);}
    if(t){aps.add(l.to);pts.push(t);}
    if(f&&t){const r=Array.from({length:25},(_,i)=>adsGc(f,t,i/24));routes.push(r);pts.push(...r);}
  }
  const v=ADS.vb?'z':ADS.v==='w'||!pts.length?'w':'r';
  let L0=-25,L1=335,B0=-56,B1=85;
  if(v==='z'){const {cx,cy,span}=ADS.vb,c0=Math.cos(cy*D2Ra),hb=ADS_H*span*c0/(2*W);L0=cx-span/2;L1=cx+span/2;B0=cy-hb;B1=cy+hb;if(B1>88){B0-=B1-88;B1=88;}if(B0<-88){B1+=-88-B0;B0=-88;}}   /* 3.144.2 확대 · 이동 */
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
  const cs=v==='w'?1:v==='z'?Math.cos(ADS.vb.cy*D2Ra):Math.cos((B0+B1)/2*D2Ra);let k=W/((L1-L0)*cs),H=(B1-B0)*k;
  if(v==='z'){}else if(H<300){const e=(300/k-(B1-B0))/2;B0-=e;B1+=e;H=300;}else if(H>520){const e=((B1-B0)*W/(520*cs)-(L1-L0))/2;L0-=e;L1+=e;k=W/((L1-L0)*cs);H=(B1-B0)*k;}
  ADS.cur={L0,L1,B0,B1,k,cs,W,H,cy:v==='z'?ADS.vb.cy:(B0+B1)/2};
  const X=lo=>(lo-L0)*k*cs,Y=la=>(B1-la)*k,f1=n=>n.toFixed(1),key=[v,L0,L1,B0,B1].map(n=>typeof n==='number'?n.toFixed(2):n).join();
  if(!_adsPath[key]){let d='';for(const o of _adsLand)for(const sh of [-720,-360,0,360,720]){if(o.b+sh<L0||o.a+sh>L1||o.d<B0||o.c>B1)continue;let px=-1e9,py=-1e9,n=0,s='';const L=o.L;
      for(let i=0;i<L.length;i+=2){const x=X(L[i]+sh),y=Y(L[i+1]);if(Math.abs(x-px)+Math.abs(y-py)<.8&&i<L.length-2)continue;s+=(n?'L':'M')+f1(x)+' '+f1(y);px=x;py=y;n++;}
      if(n>2)d+=s+'Z';}
    for(const kk in _adsPath)delete _adsPath[kk];_adsPath[key]=d;}
  const sp=L1-L0,g=sp>150?30:sp>50?10:sp>15?5:sp>6?2:1;let grat='';for(let lo=Math.ceil(L0/g)*g;lo<=L1;lo+=g)grat+=`M${f1(X(lo))} 0V${f1(H)}`;for(let la=Math.ceil(B0/g)*g;la<=B1;la+=g)grat+=`M0 ${f1(Y(la))}H${W}`;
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
  const P=S.filter(s=>s.p).map(s=>{const p=adsMv(s.p);return Object.assign({x:X(wrap(p.lon)),y:Y(p.lat)},s);});for(const q of P)box.push([q.x-12,q.y-12,q.x+12,q.y+12]);
  const sz=(L1-L0)>150?.8:1.15,pl=P.map(({l,a,p,x,y})=>{const est=a.none;
    return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${p.trk||0}) scale(${sz})"><title>${esc(l.fn)}${l.man?'':' '+esc(l.from)+'–'+esc(l.to)}</title><path d="M0 -9 L2 -2 L9 2 L9 4 L2 2 L1.5 7 L4 9 L4 10 L0 9 L-4 10 L-4 9 L-1.5 7 L-2 2 L-9 4 L-9 2 L-2 -2 Z" fill="${est?'#fff':'#1d5fd6'}" stroke="#1d5fd6" stroke-width="${est?1.6:.6}"/></g>`;}).join('')
    +P.map(({l,x,y})=>put(x,y,l.fn,'adsfn',[[15,-6],[15,14],[-15,-6,'end'],[-15,14,'end']])).join('');
  const ap=[...aps].map(c=>{const p=aptLL(c);if(!p)return '';const x=X(wrap(p[1])),y=Y(p[0]);return `<circle cx="${f1(x)}" cy="${f1(y)}" r="3" fill="#fff" stroke="#5b6678" stroke-width="1.4"><title>${c}</title></circle>`+put(x,y,c,'adsap',[[0,15,'middle'],[0,-7,'middle'],[7,4],[-7,4,'end']]);}).join('');
  const btn=(c,t)=>`<button type="button" class="btn sm${v===c?' pri':''}" data-adsv="${c}">${t}</button>`;
  const zb=(c,t,l)=>`<button type="button" class="btn sm adszb" data-adsz="${c}" aria-label="${l}" title="${l}">${t}</button>`;
  return `<div class="adsbar">${btn('w','세계 지도')}${S.length?btn('r','운항 지역 확대'):''}<span class="adszg">${zb('in','+','확대')}${zb('out','−','축소')}</span><span class="adslg"><i class="adsk on"></i>수신한 실제 위치 <i class="adsk"></i>스케줄로 계산한 예상 위치 <i class="adsk ln"></i>출발 → 도착 노선</span></div>${S.some(x=>x.p&&!x.a.none&&adsMv(x.p)!==x.p)?`<p class="msg adsmv">${tL('지도의 실제 위치는 마지막으로 받은 자리에서 속도 · 방향으로 계산해 옮긴 위치입니다.','Received positions are advanced on the map from the last report using speed and track.')}</p>`:''}
    <svg viewBox="0 0 ${W} ${f1(H)}" role="img" aria-label="자사기 위치 그림"><title>마우스 휠 · 두 손가락으로 확대, 끌어서 이동</title><rect width="${W}" height="${f1(H)}" fill="#e8eff7"/><path d="${grat}" stroke="#d6e0ec" stroke-width=".7" fill="none"/><path d="${_adsPath[key]}" fill="#fff" stroke="#a9b7c8" stroke-width=".7" stroke-linejoin="round"/>${seg}${ap}${pl}</svg>`;}
document.addEventListener('click',e=>{const b=e.target.closest('[data-adsv]');if(b){ADS.v=b.dataset.adsv;ADS.vb=null;adsDraw();return;}
  const z=e.target.closest('[data-adsz]');if(z)adsZoom(z.dataset.adsz==='in'?1/1.6:1.6,.5,.5);});
/* 3.144.2 확대 · 이동: 휠(마우스 위치 기준) · 끌기 · 두 손가락 · +/− 단추. 범위를 변경할 때마다 육지 윤곽을 그 범위로 다시 그림(선명) */
function adsRe(){if(ADS.raf)return;ADS.raf=requestAnimationFrame(()=>{ADS.raf=0;const mp=$('lvPosMap');if(mp&&ADS.S)mp.innerHTML=adsMap(ADS.S);});}
function adsVb(){if(ADS.vb)return Object.assign({},ADS.vb);const c=ADS.cur;return c?{cx:(c.L0+c.L1)/2,cy:c.cy,span:c.L1-c.L0}:null;}
function adsSet(v){if(v.span>=359){ADS.vb=null;ADS.v='w';}else ADS.vb={cx:((v.cx+180)%360+360)%360-180,cy:Math.max(-78,Math.min(78,v.cy)),span:Math.max(1.5,v.span)};adsRe();}
function adsZoom(f,fx,fy,tx=fx,ty=fy){
  const c=ADS.cur,v=adsVb();if(!c||!v)return;
  const span=Math.max(1.5,Math.min(360,v.span*f));
  if(span===v.span&&tx===fx&&ty===fy)return;
  const lon=c.L0+fx*(c.L1-c.L0),lat=c.B1-fy*(c.B1-c.B0);
  // 새 중심 위도의 축척으로 기준점을 다시 맞춘다. 극점에서는 표시 한도를 우선한다.
  let cy=v.cy;
  for(let i=0;i<20;i++){
    const h=ADS_H*span*Math.cos(cy*D2Ra)/c.W;
    const next=Math.min(78,Math.max(-78,lat-(.5-ty)*h));
    if(Math.abs(next-cy)<1e-7)break;
    cy=next;
  }
  adsSet({cx:lon-(tx-.5)*span,cy,span});
}
document.addEventListener('wheel',e=>{const sv=e.target.closest&&e.target.closest('#lvPosMap svg');if(!sv)return;e.preventDefault();const r=sv.getBoundingClientRect();adsZoom(e.deltaY>0?1.25:.8,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);},{passive:false});
{const P=new Map();let st=null;
  document.addEventListener('pointerdown',e=>{const sv=e.target.closest&&e.target.closest('#lvPosMap svg');if(!sv)return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});const r=sv.getBoundingClientRect(),c=ADS.cur;
    st={r,v:adsVb(),c:c&&Object.assign({},c),pts:new Map([...P].map(([k,o])=>[k,Object.assign({},o)]))};});
  document.addEventListener('pointermove',e=>{if(!st||!P.has(e.pointerId)||!st.v||!st.c)return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});const {r,v,c}=st,ids=[...st.pts.keys()].filter(k=>P.has(k));
    if(ids.length>=2){const a0=st.pts.get(ids[0]),b0=st.pts.get(ids[1]),a=P.get(ids[0]),b=P.get(ids[1]),d0=Math.hypot(a0.x-b0.x,a0.y-b0.y),d1=Math.hypot(a.x-b.x,a.y-b.y);if(d0>10&&d1>10){ADS.vb=v;ADS.cur=c;adsZoom(d0/d1,((a0.x+b0.x)/2-r.left)/r.width,((a0.y+b0.y)/2-r.top)/r.height,((a.x+b.x)/2-r.left)/r.width,((a.y+b.y)/2-r.top)/r.height);}return;}
    const o=st.pts.get(e.pointerId);if(!o)return;const dx=e.clientX-o.x,dy=e.pointerType==='touch'?0:e.clientY-o.y;if(Math.abs(dx)+Math.abs(dy)<3)return;
    adsSet({cx:v.cx-dx/r.width*(c.L1-c.L0),cy:v.cy+dy/r.height*(c.B1-c.B0),span:v.span});});
  const up=e=>{P.delete(e.pointerId);if(!P.size)st=null;else if(st){st.pts=new Map([...P].map(([k,o])=>[k,Object.assign({},o)]));st.v=adsVb();st.c=ADS.cur&&Object.assign({},ADS.cur);}};
  document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);}
{const _lvR0=lvRender;lvRender=function(){const r=_lvR0.apply(this,arguments);try{adsDraw();}catch(e){}return r;};}
document.addEventListener('click',e=>{if(e.target.closest('#lvPosGo'))adsLoad();});
document.addEventListener('change',e=>{if(e.target.id!=='lvPosAuto')return;clearInterval(ADS.T);if(e.target.checked){adsAuto();ADS.T=setInterval(adsAuto,60000);}});
function adsAuto(){const pg=$('pLive');if(document.visibilityState==='visible'&&pg&&!pg.hidden&&!(ADS.hold>Date.now())&&!(ADS.next>Date.now()))adsLoad();}
/* 받은 위치가 있으면 10초마다 지도만 다시 그림(조회 없음) */
setInterval(()=>{const pg=$('pLive');if(document.visibilityState==='visible'&&pg&&!pg.hidden&&!ADS.err&&$('lvPosMap')&&(ADS.S||[]).some(x=>x.p&&adsMv(x.p)!==x.p&&!x.a.none))adsRe();},10000);

document.addEventListener('keydown',e=>{if(e.target.id==='lvPosQ'&&e.key==='Enter'){e.preventDefault();adsLoad();}});
{const q=$('lvPosQ');try{if(q&&localStorage.sdAdsQ)q.value=localStorage.sdAdsQ;}catch(e){}}
window.__ADS=ADS;window.__adsAuto=()=>adsAuto();window.__adsT={adsAir,genLegs,lvCfg};
