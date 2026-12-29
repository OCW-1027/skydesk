/* ═════════ 노선망 · 공항 정보 (v3.2) ═════════
   지구본(정사 투영, 2D 캔버스) + 운항 노선 · 기종별 도달 범위 · 슬롯 등급 · 공항 검색/정보/수정 · 노선 검토.
   공항 기본 자료는 OurAirports(공개 도메인) 스냅숏, 운영 정보는 사용자가 입력해 팀 공유(DB.apx). 가정값은 싣지 않는다. */
const NT={lon:128,lat:34,z:2.2,mode:'rt',sel:null,org:'ICN',ty:'',tab:'apt',hit:[],edit:false,sn:'',rf:'ICN',rt:'',raf:0,ptr:new Map(),moved:0};
const RE=6371.0088,D2R=Math.PI/180,NM=1.852;
let _apt=null,_land=null,_bord=null;
function aptAll(){if(_apt)return _apt;const by={},list=[];for(const ln of GEO.apt.split('\n')){const a=ln.split('\t');if(a.length<10)continue;
  const o={i:a[0],c:a[1],n:a[2],city:a[3],cc:a[4],lat:+a[5],lon:+a[6],el:a[7]===''?null:+a[7],tz:a[8],sz:a[9],ko:a[10],rw:a[11]?a[11].split(';').map(r=>{const q=r.split(':');return {id:q[0],len:+q[1]||0,wid:+q[2]||0,sf:q[3],lit:q[4]==='1',cl:q[5]==='1'};}):[]};by[o.i]=o;list.push(o);}
  return _apt={by,list};}
// 공항 한 곳: 기본 자료 + 프로그램의 취항지 이름 · 시간대 + 직접 입력한 좌표
function aptOf(c){const b=aptAll().by[c],s=DB.stn[c],x=DB.apx[c],d=APT[c];if(!b&&!s&&!d)return null;
  const o=b?Object.assign({},b):{i:c,c:'',n:'',city:'',cc:'',lat:null,lon:null,el:null,tz:'',sz:'',ko:'',rw:[]};
  if(o.lat==null&&x&&x.pos){o.lat=x.pos[0];o.lon=x.pos[1];}o.nm=(s&&s.n)||(d&&d[0])||o.ko||o.city||o.n||c;o.z=(s&&s.z)||o.tz||(d&&d[1])||'';o.served=!!s;return o;}
const ccName=cc=>{try{return new Intl.DisplayNames(['ko'],{type:'region'}).of(cc)||cc;}catch(e){return cc;}};
const v3=(lat,lon)=>{const a=lat*D2R,b=lon*D2R,c=Math.cos(a);return [c*Math.cos(b),c*Math.sin(b),Math.sin(a)];};
const gcKm=(a,b)=>RE*Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])));
const aptKm=(a,b)=>a&&b&&a.lat!=null&&b.lat!=null?gcKm(v3(a.lat,a.lon),v3(b.lat,b.lon)):null;
const ntHM=m=>pad(Math.floor(m/60)%24)+':'+pad(Math.round(m)%60);
const ntDur=m=>Math.floor(m/60)+'시간 '+pad(Math.round(m%60))+'분';
const ntUnit=()=>u().rngU==='nm'?'NM':'km',ntD=km=>km==null?'–':Math.round(u().rngU==='nm'?km/NM:km).toLocaleString()+' '+ntUnit();
const ntCan=()=>myRole()!=='V';
const ntOff=(z,m)=>{try{const v=zoneOff(z,m);return isFinite(v)?v:null;}catch(e){return null;}};
function ntDec(s){const out=[];for(const part of s.split(' ')){let i=0,x=0,y=0;const nx=()=>{let r=0,sh=0,b;do{b=part.charCodeAt(i++)-63;r|=(b&31)<<sh;sh+=5;}while(b>=32);return r&1?~(r>>1):r>>1;};
    const n=[];while(i<part.length){x+=nx();y+=nx();n.push(x/100,y/100);}const V=new Float32Array(n.length/2*3);for(let k=0;k<n.length/2;k++){const p=v3(n[2*k+1],n[2*k]);V[3*k]=p[0];V[3*k+1]=p[1];V[3*k+2]=p[2];}out.push({V,L:Float32Array.from(n)});}return out;}
// 경위도 평면에서 점이 고리 안에 있는지(육지 고리는 날짜 변경선을 넘지 않게 잘려 있음)
function ntPip(L,x,y){let c=false;const m=L.length/2;for(let i=0,j=m-1;i<m;j=i++){const xi=L[2*i],yi=L[2*i+1],xj=L[2*j],yj=L[2*j+1];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;}
/* ── 지구본 그리기 ── */
const NC={sea0:'#f4f8fc',sea1:'#e2eaf3',limb:'#bfcbda',grat:'#dbe3ed',land:'#ffffff',coast:'#a9b7c8',bord:'#d3dbe6',rt:'#1d4f91',dot:'#1d4f91',base:'#0f2744',oth:'#a3b0c0',sel:'#f08c2e',rv:'#d9822b',ok:'#2e9e6b',
  ring:['#d9822b','#2e9e6b','#7a5ac8','#c0392b','#1d4f91'],lv:{3:'#c8372d',2:'#e08a1e',1:'#2e9e6b'}};
function ntSeasonRoutes(){const R={};for(const p of DB.pats){if(p.sn!==NT.sn)continue;const k=rkOf(p.fr,p.to),r=R[k]=R[k]||{k,a:[p.fr,p.to].sort()[0],b:[p.fr,p.to].sort()[1],w:0,fl:[]};r.w+=(p.dow||'').length;r.fl.push(p);}return R;}
function ntRings(){if(NT.mode!=='rg'||!NT.ty)return [];const g=DB.rng[NT.ty],mg=(DB.rng._p&&DB.rng._p.mg)||0;return ((g&&g.r)||[]).map((e,i)=>({nm:e.nm,km:e.km,eff:e.km*(1-mg/100),col:NC.ring[i%5]})).filter(e=>e.km>0);}
function ntDraw(){const cv=$('ntCv');if(!cv||$('pNet').hidden)return;plnInit();const dpr=window.devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
  if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
  if(!_land){_land=ntDec(GEO.land);_bord=ntDec(GEO.bord);}
  const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
  const R0=Math.min(w,h)/2-18,R=R0*NT.z,CX=w/2,CY=h/2,a0=NT.lat*D2R,b0=NT.lon*D2R,sa=Math.sin(a0),ca=Math.cos(a0),sb=Math.sin(b0),cb=Math.cos(b0);
  const ex=-sb,ey=cb,nx=-sa*cb,ny=-sa*sb,nz=ca,qx=ca*cb,qy=ca*sb,qz=sa;
  const P=(x,y,z)=>[CX+R*(x*ex+y*ey),CY-R*(x*nx+y*ny+z*nz),x*qx+y*qy+z*qz];
  // 바다 원판
  g.save();g.beginPath();g.arc(CX,CY,R,0,7);g.shadowColor='rgba(15,39,68,.14)';g.shadowBlur=26;const gr=g.createRadialGradient(CX-R*.25,CY-R*.3,R*.1,CX,CY,R);gr.addColorStop(0,NC.sea0);gr.addColorStop(1,NC.sea1);g.fillStyle=gr;g.fill();g.restore();
  g.save();g.beginPath();g.arc(CX,CY,R,0,7);g.clip();
  const line=(pts,n)=>{let up=true;for(let k=0;k<n;k++){const p=P(pts[3*k],pts[3*k+1],pts[3*k+2]);if(p[2]<0){up=true;continue;}if(up){g.moveTo(p[0],p[1]);up=false;}else g.lineTo(p[0],p[1]);}};
  const lineV=arr=>{let up=true;for(const q of arr){const p=P(q[0],q[1],q[2]);if(p[2]<0){up=true;continue;}if(up){g.moveTo(p[0],p[1]);up=false;}else g.lineTo(p[0],p[1]);}};
  // 경위선
  g.beginPath();g.strokeStyle=NC.grat;g.lineWidth=.6;const step=NT.z>3.5?5:NT.z>1.7?10:15;
  for(let lo=-180;lo<180;lo+=step){const a=[];for(let la=-85;la<=85;la+=5)a.push(v3(la,lo));lineV(a);}
  for(let la=-75;la<=75;la+=step){const a=[];for(let lo=-180;lo<=180;lo+=5)a.push(v3(la,lo));lineV(a);}g.stroke();
  // 육지: 뒷면으로 넘어간 점은 가장자리에 붙여 채움. 고리가 시야 중심의 반대편(대척점)을 감싸면 붙인 고리가 원판 전체를 돌게 되므로, 그때는 원판에서 고리 안쪽을 뺀 부분을 채움
  g.beginPath();const X=new Float32Array(4096),Y=new Float32Array(4096),cmp=[],TAU=Math.PI*2;
  for(const o of _land){const V=o.V,n=V.length/3;let any=false,hid=false;const xs=n>4096?new Float32Array(n):X,ys=n>4096?new Float32Array(n):Y;
    for(let k=0;k<n;k++){const x=V[3*k],y=V[3*k+1],z=V[3*k+2];let px=x*ex+y*ey,py=x*nx+y*ny+z*nz;if(x*qx+y*qy+z*qz<0){const m=Math.hypot(px,py)||1;px/=m;py/=m;hid=true;}else any=true;xs[k]=px;ys[k]=py;}
    if(!any)continue;
    if(hid){let wn=0,pa=Math.atan2(ys[n-1],xs[n-1]);for(let k=0;k<n;k++){const a=Math.atan2(ys[k],xs[k]);let d=a-pa;if(d>Math.PI)d-=TAU;else if(d<-Math.PI)d+=TAU;wn+=d;pa=a;}
      if(Math.round(wn/TAU)!==0&&!ntPip(o.L,NT.lon,NT.lat)){cmp.push([Float32Array.from(xs.subarray(0,n)),Float32Array.from(ys.subarray(0,n))]);continue;}}
    g.moveTo(CX+R*xs[0],CY-R*ys[0]);for(let k=1;k<n;k++)g.lineTo(CX+R*xs[k],CY-R*ys[k]);g.closePath();}
  g.fillStyle=NC.land;g.fill();g.strokeStyle=NC.coast;g.lineWidth=.8;g.lineJoin='round';g.stroke();
  for(const [xs,ys] of cmp){const ring=()=>{g.moveTo(CX+R*xs[0],CY-R*ys[0]);for(let k=1;k<xs.length;k++)g.lineTo(CX+R*xs[k],CY-R*ys[k]);g.closePath();};g.beginPath();g.arc(CX,CY,R,0,TAU);ring();g.fill('evenodd');g.beginPath();ring();g.stroke();}
  g.beginPath();for(const o of _bord)line(o.V,o.V.length/3);g.strokeStyle=NC.bord;g.lineWidth=.7;g.stroke();
  // 도달 범위 원
  const A=aptAll(),org=aptOf(NT.org),ov=org&&org.lat!=null?v3(org.lat,org.lon):null,rings=ntRings(),lab=[];
  const circle=(c,ang)=>{const up=Math.abs(c[2])>.98?[1,0,0]:[0,0,1];let e1=[c[1]*up[2]-c[2]*up[1],c[2]*up[0]-c[0]*up[2],c[0]*up[1]-c[1]*up[0]];const m=Math.hypot(e1[0],e1[1],e1[2]);e1=e1.map(v=>v/m);
    const e2=[c[1]*e1[2]-c[2]*e1[1],c[2]*e1[0]-c[0]*e1[2],c[0]*e1[1]-c[1]*e1[0]],cs=Math.cos(ang),sn=Math.sin(ang),a=[];for(let t=0;t<=360;t+=3){const ct=Math.cos(t*D2R),st=Math.sin(t*D2R);a.push([c[0]*cs+(e1[0]*ct+e2[0]*st)*sn,c[1]*cs+(e1[1]*ct+e2[1]*st)*sn,c[2]*cs+(e1[2]*ct+e2[2]*st)*sn]);}return a;};
  if(ov)for(const rg of rings){const ang=Math.min(Math.PI-.01,rg.eff/RE),pts=circle(ov,ang);g.beginPath();lineV(pts);g.strokeStyle=rg.col;g.lineWidth=1.8;g.setLineDash(rg.eff<rg.km?[7,4]:[]);g.stroke();g.setLineDash([]);
    if(pts.every(q=>P(q[0],q[1],q[2])[2]>0)){g.beginPath();g.globalAlpha=.045;g.fillStyle=rg.col;pts.forEach((q,i)=>{const p=P(q[0],q[1],q[2]);if(i)g.lineTo(p[0],p[1]);else g.moveTo(p[0],p[1]);});g.fill();g.globalAlpha=1;}
    let best=null;for(const q of pts){const p=P(q[0],q[1],q[2]);if(p[2]>0&&(!best||p[1]<best[1]))best=p;}if(best)lab.push({x:best[0],y:best[1]-6,t:`${i18nMsgL(rg.nm||'범위')} ${ntD(rg.eff)}`,col:rg.col});}
  // 노선
  const RT=ntSeasonRoutes(),served=new Set();const arcPts=(a,b)=>{const d=Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2]))),n=Math.max(2,Math.ceil(d/.03)),s=Math.sin(d)||1,o=[];for(let k=0;k<=n;k++){const t=k/n,p=Math.sin((1-t)*d)/s,q=Math.sin(t*d)/s;o.push([a[0]*p+b[0]*q,a[1]*p+b[1]*q,a[2]*p+b[2]*q]);}return o;};
  for(const k in RT){const r=RT[k],a=aptOf(r.a),b=aptOf(r.b);served.add(r.a);served.add(r.b);if(!a||!b||a.lat==null||b.lat==null)continue;const hot=NT.sel&&(r.a===NT.sel||r.b===NT.sel);
    g.beginPath();lineV(arcPts(v3(a.lat,a.lon),v3(b.lat,b.lon)));g.strokeStyle=NC.rt;g.globalAlpha=NT.mode==='rt'?(NT.sel?(hot?.95:.22):.7):.28;g.lineWidth=Math.min(4.2,1.1+r.w/14)*(hot?1.25:1);g.lineCap='round';g.stroke();}g.globalAlpha=1;
  // 검토 노선(점선)
  const rv=[];for(const id in DB.rts){const x=DB.rts[id];if(!x.del)rv.push(x);}if(NT.tab==='rt'&&NT.rf&&NT.rt)rv.push({fr:NT.rf,to:NT.rt,cur:1});
  for(const x of rv){const a=aptOf(x.fr),b=aptOf(x.to);if(!a||!b||a.lat==null||b.lat==null)continue;g.beginPath();lineV(arcPts(v3(a.lat,a.lon),v3(b.lat,b.lon)));g.strokeStyle=NC.rv;g.lineWidth=x.cur?2.2:1.5;g.setLineDash([6,4]);g.stroke();g.setLineDash([]);}
  // 공항 점
  NT.hit=[];const maxKm=rings.length?Math.max(...rings.map(r=>r.eff)):0,bases=new Set(DB.tails.map(t=>t.base));
  const lvOf=c=>slotLv(c,NT.sn).v;
  if(NT.z>=1.5||NT.mode!=='rt')for(const o of A.list){if(served.has(o.i))continue;const lv=lvOf(o.i);if(o.sz!=='L'&&NT.z<3.2&&!(NT.mode==='sl'&&lv))continue;const p=P(...v3(o.lat,o.lon));if(p[2]<.02||p[0]<-5||p[0]>w+5||p[1]<-5||p[1]>h+5)continue;
    let col=NC.oth,r=NT.z>4?2.2:1.5;if(NT.mode==='rg'&&ov&&maxKm){col=gcKm(ov,v3(o.lat,o.lon))<=maxKm?NC.ok:'#c9d1dc';}else if(NT.mode==='sl'&&lv){col=NC.lv[lv];r=3;}
    g.beginPath();g.arc(p[0],p[1],r,0,7);g.fillStyle=col;g.fill();NT.hit.push({x:p[0],y:p[1],i:o.i,r:6});if(NT.z>=5.5&&o.sz==='L'){lab.push({x:p[0]+5,y:p[1]+3,t:o.i,col:'#8492a4',sm:1});}}
  const svc=[...served].map(c=>aptOf(c)).filter(o=>o&&o.lat!=null);if(NT.sel&&!served.has(NT.sel)){const o=aptOf(NT.sel);if(o&&o.lat!=null)svc.push(o);}
  for(const c of [NT.rf,NT.rt]){if(NT.tab==='rt'&&c&&!svc.some(o=>o.i===c)){const o=aptOf(c);if(o&&o.lat!=null)svc.push(o);}}
  for(const o of svc){const p=P(...v3(o.lat,o.lon));if(p[2]<.02)continue;const isB=bases.has(o.i),lv=lvOf(o.i);let col=isB?NC.base:NC.dot;
    if(NT.mode==='rg'&&ov&&maxKm&&gcKm(ov,v3(o.lat,o.lon))>maxKm)col='#b9412f';if(NT.mode==='sl')col=lv?NC.lv[lv]:'#9aa8ba';
    g.beginPath();g.arc(p[0],p[1],isB?5:3.6,0,7);g.fillStyle=col;g.fill();g.lineWidth=1.5;g.strokeStyle='#fff';g.stroke();
    if(o.i===NT.sel){g.beginPath();g.arc(p[0],p[1],9.5,0,7);g.strokeStyle=NC.sel;g.lineWidth=2.2;g.stroke();}
    NT.hit.push({x:p[0],y:p[1],i:o.i,r:9,s:1});lab.push({x:p[0]+7,y:p[1]-6,t:o.i,col:'#0f2744',b:isB||o.i===NT.sel});}
  // 이름표(겹치면 생략)
  const used=[];g.textBaseline='middle';for(const L of lab.sort((a,b)=>(b.b?1:0)-(a.b?1:0))){g.font=`${L.b?700:600} ${L.sm?10:11}px "IBM Plex Mono",monospace`;const tw=g.measureText(L.t).width,bx=[L.x-2,L.y-7,L.x+tw+2,L.y+7];
    if(!L.col.startsWith('#0f')&&!L.sm){g.font='600 11px "IBM Plex Sans KR",sans-serif';}
    if(used.some(q=>bx[0]<q[2]&&bx[2]>q[0]&&bx[1]<q[3]&&bx[3]>q[1]))continue;used.push(bx);g.lineWidth=3;g.strokeStyle='rgba(255,255,255,.92)';g.strokeText(L.t,L.x,L.y);g.fillStyle=L.col;g.fillText(L.t,L.x,L.y);}
  g.restore();g.beginPath();g.arc(CX,CY,R,0,7);g.strokeStyle=NC.limb;g.lineWidth=1;g.stroke();
  // 범례
  const sv=served.size,rn=Object.keys(RT).length,wk=Object.values(RT).reduce((s,r)=>s+r.w,0);
  $('ntLeg').innerHTML=NT.mode==='rt'?`<b>${esc(NT.sn)}</b> · 취항지 ${sv}곳 · 노선 ${rn}개 · 주 ${wk}편(편도) <span class="lg"><i style="background:${NC.base}"></i>거점</span><span class="lg"><i style="background:${NC.dot}"></i>취항지</span><span class="lg"><i class="ln"></i>선 굵기 = 주간 편수</span><span class="lg"><i class="ln dash"></i>검토 노선</span>`
    :NT.mode==='rg'?(rings.length?`<b>${esc(NT.org)}</b> 출발 · ${esc(ntTyName(NT.ty))} ${rings.map(r=>`<span class="lg"><i class="ln" style="background:${r.col}"></i>${esc(i18nMsgL(r.nm||'범위'))} ${ntD(r.eff)}</span>`).join('')}<span class="lg"><i style="background:${NC.ok}"></i>범위 안</span><span class="lg"><i style="background:#b9412f"></i>범위 밖 취항지</span> · 대권 거리 · 무풍 기준 참고용`:'오른쪽 「항속거리」 탭에서 기종별 항속거리를 입력하면 원이 표시됩니다.')
    :`슬롯 등급 · ${esc((iataSn(NT.sn)||{}).col||NT.sn)} 기준(IATA 목록 ${esc(iataList().upd)} + 직접 입력) <span class="lg"><i style="background:${NC.lv[3]}"></i>레벨 3</span><span class="lg"><i style="background:${NC.lv[2]}"></i>레벨 2</span><span class="lg"><i style="background:${NC.lv[1]}"></i>레벨 1</span><span class="lg"><i style="background:#9aa8ba"></i>목록에 없음</span>`;}
const ntRedraw=()=>{cancelAnimationFrame(NT.raf);NT.raf=requestAnimationFrame(ntDraw);};
const ntTyName=t=>TYPES[t]?TYPES[t].name:t;
function ntFly(lat,lon,z){const l0=NT.lat,o0=NT.lon,z0=NT.z,t0=performance.now();let d=((lon-o0+540)%360)-180;const z1=z||z0;
  const stp=t=>{const k=Math.min(1,(t-t0)/420),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;NT.lat=l0+(lat-l0)*e;NT.lon=o0+d*e;NT.z=z0+(z1-z0)*e;ntDraw();if(k<1)requestAnimationFrame(stp);};requestAnimationFrame(stp);}
function ntFit(){const R=ntSeasonRoutes(),cs=new Set();for(const k in R){cs.add(R[k].a);cs.add(R[k].b);}const vs=[...cs].map(c=>aptOf(c)).filter(o=>o&&o.lat!=null).map(o=>v3(o.lat,o.lon));if(!vs.length){ntFly(34,128,2.2);return;}
  const s=vs.reduce((a,v)=>[a[0]+v[0],a[1]+v[1],a[2]+v[2]],[0,0,0]),m=Math.hypot(...s)||1,c=s.map(v=>v/m),dm=Math.max(...vs.map(v=>Math.acos(Math.max(-1,Math.min(1,v[0]*c[0]+v[1]*c[1]+v[2]*c[2])))));
  ntFly(Math.asin(c[2])/D2R,Math.atan2(c[1],c[0])/D2R,dm>1.35?1:Math.min(8,.94/Math.sin(dm+.1)));}
/* ── 선택 · 검색 ── */
function ntSel(c,fly){NT.sel=c;NT.edit=false;const o=c&&aptOf(c);if(c)ntTab('apt');if(o&&o.lat!=null&&fly)ntFly(o.lat,o.lon,Math.max(NT.z,3));else ntRedraw();ntPanel();}
function ntSearch(q){q=q.trim();const box=$('ntRes');if(!q){box.hidden=true;return;}const Q=q.toUpperCase(),ql=q.toLowerCase(),A=aptAll(),out=[],seen=new Set();
  const add=(c,sc)=>{if(seen.has(c))return;seen.add(c);out.push([sc,c]);};
  for(const c in DB.stn){const s=DB.stn[c];if(c===Q)add(c,100);else if(c.startsWith(Q)||(s.n||'').includes(q))add(c,80);}
  for(const o of A.list){if(o.i===Q)add(o.i,95);else if(o.c===Q)add(o.i,90);else if(o.i.startsWith(Q))add(o.i,60+(o.sz==='L'?5:0));else if(q.length>=2&&((o.ko&&o.ko.includes(q))||o.city.toLowerCase().startsWith(ql)||o.n.toLowerCase().includes(ql)||(APT[o.i]&&APT[o.i][0].includes(q))))add(o.i,40+(o.sz==='L'?5:0));if(out.length>60)break;}
  out.sort((a,b)=>b[0]-a[0]);box.innerHTML=out.slice(0,12).map(([s,c])=>{const o=aptOf(c);return `<button data-ap="${c}"><b class="mono">${c}</b> ${esc(o.nm)} <small>${esc(o.n&&o.n!==o.nm?o.n+' · ':'')}${esc(ccName(o.cc))}${o.served?' · 취항지':''}</small></button>`;}).join('')||'<div class="msg">일치하는 공항이 없습니다. 공항 코드(3글자)나 도시 이름으로 검색해 보세요.</div>';box.hidden=false;}
/* ── 오른쪽 패널 ── */
const APF=[['slot','슬롯 등급(IATA 목록과 다를 때만 입력)','sel'],['coord','슬롯 조정 기관 · 연락처','t'],['hours','운영 시간 · 야간 제한(커퓨)','t'],['rff','소방 등급(RFFS)','s'],['pcn','포장 강도(PCN · PCR)','s'],['stand','주기장 · 탑승교','t'],['gha','지상 조업사','t'],['fuel','급유','s'],['cat','기내식','s'],['mx','정비 지원','s'],['term','터미널 · 체크인 카운터','t'],['mct','최소 연결 시간(MCT)','s'],['ctc','연락처(CTC Point)','ta'],['fee','공항 사용료 · 비고','ta']];
const SLV={'':'미입력','1':'레벨 1(비혼잡)','2':'레벨 2(일정 조정)','3':'레벨 3(슬롯 조정 · 혼잡 공항)'},SFN={ASP:'아스팔트',ASPH:'아스팔트',ASPHALT:'아스팔트',BIT:'아스팔트',CON:'콘크리트',CONC:'콘크리트',CONCRETE:'콘크리트',PEM:'포장',P:'포장',GRS:'잔디',GRASS:'잔디',GVL:'자갈',GRE:'자갈',U:'–',UNK:'–'};
const ntCanApt=c=>{const r=myRole();if(r==='A')return true;if(r!=='E')return false;const ms=myStn();return !ms||ms.includes(c);};
function ntTab(v){NT.tab=v;['apt','rt','rg'].forEach(k=>$('nt-'+k).hidden=k!==v);$('ntTab').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));}
function ntPanel(){if(NT.tab==='apt')ntApt();else if(NT.tab==='rt')ntRt();else ntRng();}
function ntApt(){const el=$('nt-apt'),c=NT.sel,o=c&&aptOf(c);if(!o){el.innerHTML='<div class="ntempty"><b>공항을 선택하세요</b><p>지구본의 공항 점을 누르거나, 위 검색 칸에 공항 코드 · 도시 이름을 입력하세요.<br>정기편이 있는 전 세계 대형 · 중형 공항 '+GEO.n.toLocaleString()+'곳의 기본 자료가 들어 있습니다.</p></div>';return;}
  const now=Date.now()/60000,off=o.z?ntOff(o.z,now):null,lt=off==null?'':ntHM((((now+off)%1440)+1440)%1440),os=m=>(m<0?'−':'+')+Math.floor(Math.abs(m)/60)+(Math.abs(m)%60?':'+pad(Math.abs(m)%60):'');
  const y=new Date().getUTCFullYear(),o1=o.z?ntOff(o.z,Date.UTC(y,0,15)/60000):0,o2=o.z?ntOff(o.z,Date.UTC(y,6,15)/60000):0,base=aptOf(NT.org),dk=aptKm(base,o);
  const x=DB.apx[c]||{f:{}},f=x.f||{},cf=DB.cfg.curfew&&DB.cfg.curfew.list&&DB.cfg.curfew.list[c],rw=o.rw.filter(r=>!r.cl).sort((a,b)=>b.len-a.len),mx=rw[0];
  const SLo=slotLv(c,NT.sn),IA=iataList(),IR=IA.by[c],R=ntSeasonRoutes(),mine=Object.values(R).filter(r=>r.a===c||r.b===c).sort((a,b)=>b.w-a.w),can=ntCanApt(c);
  const row=(k,v)=>`<div><dt>${k}</dt><dd>${v}</dd></div>`;
  let h=`<div class="nthd"><div class="code mono">${c}${o.c?`<small>${o.c}</small>`:''}</div><div class="nm"><b>${esc(o.nm)}</b><span>${esc(o.n||'')}</span><span>${esc([o.city,ccName(o.cc)].filter(Boolean).join(' · '))}</span></div></div>
  <div class="ntbd">${o.served?'<span class="ntg on">취항지</span>':'<span class="ntg">미취항</span>'}${o.sz?`<span class="ntg">${o.sz==='L'?'대형 공항':'중형 공항'}</span>`:''}${SLo.v?`<span class="ntg lv${SLo.v}" title="${esc(SLo.src)}">슬롯 레벨 ${SLo.v}</span>`:''}
    <span class="sp"></span><button class="btn sm" data-na="fr">출발지 기준 검토</button><button class="btn sm" data-na="to">도착지 기준 검토</button></div>
  <h4>기본 정보</h4><dl class="ntdl">${row('현지 시각',off==null?'–':`<b class="mono">${lt}</b> (UTC${os(off)}) · ${esc(o.z)}`)}${row('서머타임',!o.z?'–':o1===o2?'없음':`있음 (UTC${os(Math.min(o1,o2))} ↔ UTC${os(Math.max(o1,o2))})`)}
    ${row('좌표',o.lat==null?'자료 없음':`${Math.abs(o.lat).toFixed(4)}°${o.lat>=0?'N':'S'} ${Math.abs(o.lon).toFixed(4)}°${o.lon>=0?'E':'W'}`)}${row('표고',o.el==null?'–':`${o.el.toLocaleString()} ft (${Math.round(o.el*.3048).toLocaleString()} m)`)}
    ${row(`${esc(NT.org)}에서 거리`,dk==null?'–':c===NT.org?'–':`${Math.round(dk).toLocaleString()} km · ${Math.round(dk/NM).toLocaleString()} NM`)}${row('최장 활주로',mx?`${Math.round(mx.len*.3048).toLocaleString()} m (${mx.len.toLocaleString()} ft) · ${esc(mx.id)}`:'자료 없음')}
    ${cf?row('커퓨(점검 기준)',`<span class="mono">${ntHM(cf[0])}–${ntHM(cf[1])}</span> 현지 · 「설정 → 점검 기준」`):''}</dl>`;
  const lk=u=>{if(!u)return '';const q=u.match(/(https?:\/\/)?(www\.[^\s,;]+|[a-z0-9-]+\.[a-z.]+\/[^\s,;]*)/i);return q?`<a target="_blank" rel="noopener" href="${/^https?:/.test(q[0])?q[0]:'https://'+q[0]}">${esc(q[0].replace(/^https?:\/\//,''))}</a>`:esc(u);};
  h+=`<h4>슬롯 조정(IATA) <small>WASG 부속 12.7 · ${esc(IA.upd)} 갱신${IA.mine?'(붙여넣은 목록)':''}</small></h4>`+(IR?`<dl class="ntdl">${row('시즌별 레벨',IA.seasons.map(s=>`<span class="mono">${s}</span> <b>${IR.L[s]||'1'}</b>`).join(' · '))}${row(`${esc(NT.sn)} 시즌 적용`,SLo.v?`레벨 ${SLo.v} <small class="by">${esc(SLo.src)}</small>`:'–')}</dl><dl class="ntdl wide">${IR.mail?row('SCR/SMA 이메일 · 신청처',esc(IR.mail)):''}${IR.portal?row('온라인 포털',lk(IR.portal)):''}${IR.web?row('조정 기관 누리집',lk(IR.web)):''}${IR.note?row('비고(원문)',esc(IR.note)):''}</dl>`
    :`<p class="msg">IATA 레벨 2 · 3 공항 목록에 없습니다(슬롯 조정 대상이 아닌 레벨 1 공항으로 처리합니다. 목록은 조정 기관의 통보를 모은 것이라 빠진 공항이 있을 수 있습니다).${SLo.src==='직접 입력'?' 직접 입력한 등급: 레벨 '+SLo.v:''}</p>`);
  if(rw.length)h+=`<h4>활주로 ${rw.length}개</h4><table class="nttb"><tr><th>방향</th><th>길이</th><th>폭</th><th>포장</th><th>등화</th></tr>${rw.map(r=>`<tr><td class="c mono">${esc(r.id)}</td><td class="c mono">${Math.round(r.len*.3048).toLocaleString()} m</td><td class="c mono">${r.wid?Math.round(r.wid*.3048)+' m':'–'}</td><td class="c">${esc(SFN[(r.sf||'').toUpperCase()]||r.sf||'–')}</td><td class="c">${r.lit?'있음':'–'}</td></tr>`).join('')}</table>`;
  h+=`<h4>자사 운항 <small>${esc(NT.sn)} 시즌</small></h4>`+(mine.length?`<table class="nttb"><tr><th>노선</th><th>주간 편수</th><th>편명 · 현지 시각 · 요일 · 기종</th></tr>${mine.map(r=>`<tr><td class="c mono">${r.a===c?r.b:r.a}</td><td class="c mono">${r.w}</td><td class="l">${r.fl.slice().sort((a,b)=>a.fn<b.fn?-1:1).map(p=>`<span class="fl"><b>${esc(p.fn)}</b> ${p.fr}–${p.to} ${ntHM(p.dep)}–${ntHM(p.arr)} ${p.dow==='1234567'?tL('매일','daily'):p.dow} ${esc(p.ty)}</span>`).join('')}</td></tr>`).join('')}</table>`:'<p class="msg">이 시즌에 운항하는 노선이 없습니다.</p>');
  // 운영 정보(직접 입력)
  h+=`<h4>운영 정보 <small>직접 입력 · 팀 공유</small>${can?`<button class="btn sm" data-na="${NT.edit?'cancel':'edit'}">${NT.edit?'취소':'수정'}</button>`:''}</h4>`;
  if(NT.edit){h+=`<div class="ntform">${APF.map(([k,nm,ty])=>{const v=f[k]?f[k].v:'';return `<label class="fld${ty==='ta'||ty==='t'?' w2':''}"><span>${nm}</span>${ty==='sel'?`<select data-af="${k}">${Object.keys(SLV).map(s=>`<option value="${s}"${s===v?' selected':''}>${s?SLV[s]:'IATA 목록 따름'}</option>`).join('')}</select>`:ty==='ta'?`<textarea data-af="${k}" rows="3">${esc(v)}</textarea>`:`<input data-af="${k}" value="${esc(v)}">`}</label>`;}).join('')}
      ${aptAll().by[c]?'':`<label class="fld"><span>위도(북위 +)</span><input id="afLat" inputmode="decimal" value="${x.pos?x.pos[0]:''}"></label><label class="fld"><span>경도(동경 +)</span><input id="afLon" inputmode="decimal" value="${x.pos?x.pos[1]:''}"></label>`}
      <label class="fld w2"><span>출처 · 근거(AIP, 공항 공지, 사내 자료 등)</span><input id="afSrc" value="${esc(x.src||'')}"></label><label class="fld"><span>확인일</span><input type="date" id="afChk" value="${esc(x.chk||today())}"></label>
      <div class="w2 acts"><button class="btn pri" data-na="save">저장</button><span class="msg" id="afMsg">확인된 내용만 입력하세요. 비워 둔 항목은 「미입력」으로 남습니다.</span></div></div>`;}
  else{const fl=APF.filter(([k])=>f[k]&&f[k].v!==''&&f[k].v!=null);h+=fl.length?`<dl class="ntdl wide">${fl.map(([k,nm])=>row(nm,(k==='slot'?SLV[f[k].v]:esc(f[k].v).replace(/\n/g,'<br>'))+`<small class="by">${esc(f[k].by||'')} ${f[k].u?dstr(Math.floor(f[k].u/864e5)).slice(2):''}</small>`)).join('')}</dl><p class="msg">${x.src?'출처: '+esc(x.src)+' · ':''}${x.chk?'확인일 '+esc(x.chk)+' · ':''}미입력 ${APF.length-fl.length}개 항목</p>`
      :`<p class="msg">아직 입력된 운영 정보가 없습니다. ${can?'「수정」을 눌러 슬롯 등급, 운영 시간, 조업사, 연락처 등을 입력하면 팀 공유 폴더로 함께 공유됩니다.':''}</p>`;}
  const ic=o.c,gq=encodeURIComponent((o.n||o.nm)+' airport');
  h+=`<h4>외부 자료 바로 가기</h4><div class="ntlk">${ic?`<a target="_blank" rel="noopener" href="https://ourairports.com/airports/${ic}/">OurAirports(제원 · 주파수)</a><a target="_blank" rel="noopener" href="https://skyvector.com/airport/${ic}">SkyVector(차트)</a><a target="_blank" rel="noopener" href="https://metar-taf.com/${ic}">기상(METAR · TAF)</a>`:''}<a target="_blank" rel="noopener" href="https://www.flightradar24.com/airport/${c.toLowerCase()}">Flightradar24(실시간 운항)</a>${o.lat!=null?`<a target="_blank" rel="noopener" href="https://www.google.com/maps/@${o.lat},${o.lon},13z">Google 지도</a>`:''}<a target="_blank" rel="noopener" href="https://www.google.com/search?q=${gq}">공항 누리집 검색</a><a target="_blank" rel="noopener" href="https://www.iata.org/en/policy/slots/slot-guidelines/">IATA 슬롯 지침(레벨 목록)</a></div>
  <p class="msg">기본 정보 · 활주로: OurAirports ${GEO.snap} 기준(공개 자료). 실제 운항 판단은 AIP · NOTAM 등 공식 자료로 확인하세요.</p>`;
  el.innerHTML=h;}
function ntAptSave(){if(recStale('apx',NT.sel,NT.tok)){$('afMsg').textContent=recStaleT();return;}const c=NT.sel,x=Object.assign({f:{}},DB.apx[c]||{}),f=x.f=Object.assign({},x.f),now=Date.now(),me=DB.ui.me||'';let n=0;
  document.querySelectorAll('#nt-apt [data-af]').forEach(i=>{const k=i.dataset.af,v=i.value.trim(),old=f[k]?f[k].v:'';if(v!==old){f[k]={v,u:now,by:me};n++;}});
  const la=$('afLat'),lo=$('afLon');if(la&&lo){const a=parseFloat(la.value),b=parseFloat(lo.value);if(isFinite(a)&&isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180){x.pos=[a,b];n++;}else if(la.value.trim()||lo.value.trim()){$('afMsg').textContent='위도는 −90~90, 경도는 −180~180 사이의 숫자로 입력해 주세요.';return;}}
  if($('afSrc').value.trim()!==(x.src||''))n++;x.src=$('afSrc').value.trim();x.chk=$('afChk').value;planSave('apx',c,x);NT.edit=false;dirty();ntApt();ntRedraw();}
/* 노선 검토 */
function ntRt(){const el=$('nt-rt'),A=aptOf(NT.rf),B=aptOf(NT.rt),P=DB.rng._p||{},spd=P.spd||830,add=P.add==null?30:P.add,mg=P.mg||0,can=ntCan();
  let h=`<div class="ntod"><label class="fld"><span>출발</span><input id="rtFr" class="mono" maxlength="3" value="${esc(NT.rf||'')}" placeholder="ICN"></label><button class="btn sm" data-nr="swap" title="출발 · 도착 교환">⇄</button><label class="fld"><span>도착</span><input id="rtTo" class="mono" maxlength="3" value="${esc(NT.rt||'')}" placeholder="코드"></label></div>`;
  if(!A||!B||NT.rf===NT.rt)h+=`<p class="msg">${NT.rf&&NT.rt&&NT.rf===NT.rt?'출발지와 도착지가 같습니다.':(NT.rt&&!B)||(NT.rf&&!A)?'공항 코드를 확인해 주세요. 목록에 없는 공항은 「스케줄 → 취항지」에서 먼저 추가합니다.':'출발 · 도착 공항 코드를 입력하거나, 공항 정보에서 「도착지 기준 검토」를 누르세요.'}</p>`;
  else{const km=aptKm(A,B),now=Date.now()/60000,dz=A.z&&B.z?ntOff(B.z,now)-ntOff(A.z,now):null,R=ntSeasonRoutes(),ex=R[rkOf(NT.rf,NT.rt)],est=km==null?null:km/spd*60+add;
    const sl=c=>{const o=slotLv(c,NT.sn);return o.v?`레벨 ${o.v} <small class="by">${esc(o.src)}</small>`:'IATA 목록에 없음(레벨 1)';},hr=c=>{const x=DB.apx[c];return x&&x.f&&x.f.hours&&x.f.hours.v?esc(x.f.hours.v):'미입력';},lr=o=>{const r=o.rw.filter(q=>!q.cl).sort((a,b)=>b.len-a.len)[0];return r?Math.round(r.len*.3048).toLocaleString()+' m':'–';};
    h+=`<div class="ntkm"><div><span>대권 거리</span><b>${km==null?'좌표 없음':Math.round(km).toLocaleString()+' km'}</b><small>${km==null?'':Math.round(km/NM).toLocaleString()+' NM'}</small></div><div><span>예상 비행시간</span><b>${est==null?'–':ntDur(est)}</b><small>거리 ÷ ${spd} km/h + ${add}분</small></div><div><span>시차(도착 − 출발)</span><b>${dz==null?'–':(dz>0?'+':dz<0?'−':'')+Math.floor(Math.abs(dz)/60)+'시간'+(Math.abs(dz)%60?' '+Math.abs(dz)%60+'분':'')}</b><small>오늘 기준</small></div></div>`;
    if(ex)h+=`<p class="note ok">${esc(NT.sn)} 시즌에 이미 운항 중 — 주 ${ex.w}편(편도). ${ex.fl.slice(0,4).map(p=>`${esc(p.fn)} ${ntHM(p.dep)}–${ntHM(p.arr)}`).join(' · ')}${ex.fl.length>4?' 외':''}</p>`;
    const tys=Object.keys(TYPES);h+=`<h4>기종별 도달 판정 <small>항로 여유율 ${mg}% 반영</small></h4><table class="nttb"><tr><th>기종</th><th>항속거리 구분</th><th>기준 거리</th><th>판정</th><th>여유</th></tr>${tys.map(t=>{const g=DB.rng[t],es=((g&&g.r)||[]).filter(e=>e.km>0);if(!es.length)return `<tr><td class="c">${esc(ntTyName(t))}</td><td class="c" colspan="4">항속거리 미입력</td></tr>`;return es.map((e,i)=>{const eff=e.km*(1-mg/100),okk=km!=null&&km<=eff;return `<tr>${i?'':`<td class="c" rowspan="${es.length}">${esc(ntTyName(t))}</td>`}<td class="c">${esc(e.nm||'–')}</td><td class="c mono">${ntD(eff)}</td><td class="c"><b class="${okk?'okc':'ngc'}">${km==null?'–':okk?'가능':'초과'}</b></td><td class="c mono">${km==null?'–':(okk?'+':'−')+ntD(Math.abs(eff-km))}</td></tr>`;}).join('');}).join('')}</table>
    <h4>양쪽 공항</h4><table class="nttb"><tr><th></th><th>${esc(NT.rf)} ${esc(A.nm)}</th><th>${esc(NT.rt)} ${esc(B.nm)}</th></tr><tr><td class="c">슬롯 등급</td><td class="c">${sl(NT.rf)}</td><td class="c">${sl(NT.rt)}</td></tr><tr><td class="c">운영 시간 · 커퓨</td><td class="c">${hr(NT.rf)}</td><td class="c">${hr(NT.rt)}</td></tr><tr><td class="c">최장 활주로</td><td class="c mono">${lr(A)}</td><td class="c mono">${lr(B)}</td></tr><tr><td class="c">취항 여부</td><td class="c">${A.served?'취항지':'미취항'}</td><td class="c">${B.served?'취항지':'미취항'}</td></tr></table>
    <p class="msg">거리는 대권(최단) 거리이며 실제 항로 · 바람 · 우회에 따라 달라집니다. 예상 비행시간과 도달 판정은 검토용 참고값입니다.</p>
    ${can?`<div class="ntsv"><select id="rtSt"><option value="R">검토</option><option value="G">추진</option><option value="H">보류</option><option value="D">취항</option></select><input id="rtMemo" placeholder="메모(예: 주 3회, 2027 하계 목표)"><button class="btn pri" data-nr="save">검토 노선 저장</button></div>`:''}`;}
  const xs=Object.values(DB.rts).filter(x=>!x.del).sort((a,b)=>(b.u||0)-(a.u||0)),STN={R:'검토',G:'추진',H:'보류',D:'취항'};
  h+=`<h4>검토 노선 목록 <small>${xs.length}건 · 팀 공유</small></h4>`+(xs.length?`<table class="nttb"><tr><th>노선</th><th>거리</th><th>상태</th><th>메모</th><th>입력자</th><th></th></tr>${xs.map(x=>{const km=aptKm(aptOf(x.fr),aptOf(x.to));return `<tr><td class="c mono"><button class="lk" data-rv="${x.id}">${esc(x.fr)}–${esc(x.to)}</button></td><td class="c mono">${km==null?'–':Math.round(km).toLocaleString()}</td><td class="c"><span class="ntg st${x.st}">${STN[x.st]||'검토'}</span></td><td class="l">${esc(x.memo||'')}</td><td class="c">${esc(x.by||'')}</td><td class="c">${can?`<button class="btn sm danger" data-rd="${x.id}">삭제</button>`:''}</td></tr>`;}).join('')}</table>`:'<p class="msg">저장한 검토 노선이 없습니다.</p>');
  h+=`<details class="ntpar"><summary>계산 기준 수정</summary><div class="ntform"><label class="fld"><span>평균 속도(km/h)</span><input id="rpSpd" inputmode="numeric" value="${spd}"${can?'':' disabled'}></label><label class="fld"><span>이착륙 가산(분)</span><input id="rpAdd" inputmode="numeric" value="${add}"${can?'':' disabled'}></label><div class="w2 msg">예상 비행시간 = 대권 거리 ÷ 평균 속도 + 가산. 사내 기준에 맞게 수정해 사용하세요.</div></div></details>`;
  el.innerHTML=h;const st=$('rtSt');if(st&&A&&B){const k=Object.values(DB.rts).find(x=>!x.del&&x.fr===NT.rf&&x.to===NT.rt);if(k){st.value=k.st;$('rtMemo').value=k.memo||'';}}}
/* 항속거리 */
function ntRng(){const el=$('nt-rg'),P=DB.rng._p||{},mg=P.mg||0,can=ntCan(),un=ntUnit(),dv=km=>km>0?Math.round(u().rngU==='nm'?km/NM:km):'',DEF=['만석 기준','최대(연료 만재)','기타'];
  const cnt={};for(const t of DB.tails)cnt[t.type]=(cnt[t.type]||0)+1;
  el.innerHTML=`<div class="ntrgh"><label class="fld"><span>지도 기준 공항</span><select id="ntOrg">${[...new Set([...DB.tails.map(t=>t.base),...Object.keys(DB.stn)])].map(c=>`<option${c===NT.org?' selected':''}>${c}</option>`).join('')}</select></label><label class="fld"><span>단위</span><select id="rgU"><option value="km"${un==='km'?' selected':''}>km</option><option value="nm"${un==='NM'?' selected':''}>NM(해리)</option></select></label><label class="fld"><span>항로 여유율(%)</span><input id="rgMg" inputmode="numeric" value="${mg}"${can?'':' disabled'}></label></div>
  <p class="msg">기종별 항속거리를 구분(탑재 조건)마다 입력하면 지도에 원으로 표시되고 「노선 검토」의 도달 판정에 사용됩니다. 항로 여유율을 입력하면 그 비율만큼 줄여서 표시합니다(점선).</p>
  ${Object.keys(TYPES).map(t=>{const g=DB.rng[t],rs=(g&&g.r&&g.r.length?g.r:DEF.map(nm=>({nm,km:0})));return `<div class="ntty${t===NT.ty?' on':''}" data-ty="${t}"><div class="hd"><button class="lk" data-rg="${t}"><b>${esc(ntTyName(t))}</b></button><small>${cnt[t]?cnt[t]+'대':'보유 없음'}</small><span class="sp"></span>${t===NT.ty?'<span class="ntg on">지도 표시 중</span>':`<button class="btn sm" data-rg="${t}">지도에 표시</button>`}</div>
    ${rs.map((e,i)=>`<div class="rw"><i style="background:${NC.ring[i%5]}"></i><input data-rn="${i}" value="${esc(e.nm||'')}" placeholder="구분 이름"${can?'':' disabled'}><input data-rk="${i}" class="mono" inputmode="numeric" value="${dv(e.km)}" placeholder="거리"${can?'':' disabled'}><span>${un}</span></div>`).join('')}
    ${can&&rs.length<5?`<button class="btn sm" data-ra="${t}">구분 추가</button>`:''}${g&&g.by?`<small class="by">${esc(g.by)} ${dstr(Math.floor(g.u/864e5)).slice(2)}</small>`:''}</div>`;}).join('')}
  <p class="msg">항속거리는 탑재량 · 좌석 구성 · 예비 연료 기준에 따라 달라지므로, 사내 성능 자료의 값을 입력해 주세요. 원은 무풍 · 대권 거리 기준 참고용입니다.</p>`;}
function ntRngSave(box){const t=box.dataset.ty,r=[];box.querySelectorAll('[data-rk]').forEach(i=>{const k=+i.dataset.rk,nm=box.querySelector(`[data-rn="${k}"]`).value.trim(),v=parseFloat(i.value.replace(/,/g,''));r.push({nm,km:isFinite(v)&&v>0?Math.round(u().rngU==='nm'?v*NM:v):0});});
  planSave('rng',t,{r});if(!NT.ty&&r.some(e=>e.km>0))NT.ty=t;dirty();ntRedraw();}
/* ── 열기 · 초기화 ── */
function netOpen(){plnInit();const ss=$('ntSn');ss.innerHTML=snOpts();const t0=today();if(!NT.sn||!DB.seasons.some(s=>s.id===NT.sn))NT.sn=(DB.seasons.find(s=>s.from<=t0&&t0<=s.to)||DB.seasons[0]||{}).id||'';ss.value=NT.sn;
  if(!DB.stn[NT.org]&&!aptAll().by[NT.org])NT.org=(DB.tails[0]&&DB.tails[0].base)||'ICN';if(!NT.ty)NT.ty=Object.keys(TYPES).find(t=>DB.rng[t]&&DB.rng[t].r&&DB.rng[t].r.some(e=>e.km>0))||'';
  $('ntMode').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===NT.mode)));ntTab(NT.tab);ntPanel();
  requestAnimationFrame(()=>{ntDraw();if(!NT.fitted){NT.fitted=1;ntFit();}});}
function netInit(){const cv=$('ntCv');if(!cv)return;try{window.__nt={NT,redraw:()=>ntRedraw()};}catch(_){}   /* 3.101.1 시험용(화면 확인) */
  const pos=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);NT.ptr.set(e.pointerId,pos(e));NT.pt=e.pointerType;if(NT.ptr.size===1)NT.moved=0;NT.pd=NT.ptr.size===2?Math.hypot(...[...NT.ptr.values()].reduce((a,b)=>[a[0]-b[0],a[1]-b[1]])):0;NT.pz=NT.z;});
  cv.addEventListener('pointermove',e=>{const p=NT.ptr.get(e.pointerId);if(!p){const q=pos(e);cv.style.cursor=NT.hit.some(h=>Math.hypot(h.x-q[0],h.y-q[1])<=h.r)?'pointer':'grab';return;}const q=pos(e);
    if(NT.ptr.size===2){NT.ptr.set(e.pointerId,q);const d=Math.hypot(...[...NT.ptr.values()].reduce((a,b)=>[a[0]-b[0],a[1]-b[1]]));if(NT.pd)NT.z=Math.max(1,Math.min(16,NT.pz*d/NT.pd));NT.moved=9;ntRedraw();return;}
    const dx=q[0]-p[0],dy=q[1]-p[1];NT.moved+=Math.abs(dx)+Math.abs(dy);const R=(Math.min(cv.clientWidth,cv.clientHeight)/2-18)*NT.z;NT.lon=((NT.lon-dx/R/D2R/Math.max(.3,Math.cos(NT.lat*D2R))+540)%360)-180;NT.lat=Math.max(-85,Math.min(85,NT.lat+dy/R/D2R));NT.ptr.set(e.pointerId,q);ntRedraw();});
  const up=e=>{const had=NT.ptr.delete(e.pointerId),tch=e.pointerType!=='mouse';if(!had||NT.moved>(tch?12:5)||NT.ptr.size)return;const q=pos(e);let best=null;for(const h of NT.hit){const d=Math.hypot(h.x-q[0],h.y-q[1]);if(d<=(tch?Math.max(h.r,18):h.r)&&(!best||(h.s||0)>(best.s||0)||((h.s||0)===(best.s||0)&&d<best.d)))best=Object.assign({d},h);}
    if(best){if(NT.tab==='rt'){if(!NT.rf||NT.rf===best.i)NT.rf=best.i;else NT.rt=best.i;ntRt();ntRedraw();}else ntSel(best.i);}else if(NT.sel&&NT.tab==='apt'){ntSel(null);}};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>NT.ptr.delete(e.pointerId));
  cv.addEventListener('wheel',e=>{e.preventDefault();NT.z=Math.max(1,Math.min(16,NT.z*(e.deltaY<0?1.14:1/1.14)));ntRedraw();},{passive:false});
  $('ntZi').addEventListener('click',()=>ntFly(NT.lat,NT.lon,Math.min(16,NT.z*1.5)));$('ntZo').addEventListener('click',()=>ntFly(NT.lat,NT.lon,Math.max(1,NT.z/1.5)));$('ntFit').addEventListener('click',ntFit);
  $('ntHome').addEventListener('click',()=>{const o=aptOf(NT.org);if(o&&o.lat!=null)ntFly(o.lat,o.lon,3);});
  $('ntSn').addEventListener('change',e=>{NT.sn=e.target.value;ntRedraw();ntPanel();});
  $('ntMode').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{NT.mode=b.dataset.v;$('ntMode').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));if(NT.mode==='rg'){ntTab('rg');ntPanel();}ntRedraw();}));
  $('ntTab').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{ntTab(b.dataset.v);ntPanel();ntRedraw();}));
  const q=$('ntQ');q.addEventListener('input',()=>ntSearch(q.value));q.addEventListener('focus',()=>ntSearch(q.value));q.addEventListener('keydown',e=>{if(e.key==='Enter'){const b=$('ntRes').querySelector('button');if(b)b.click();}else if(e.key==='Escape')$('ntRes').hidden=true;});
  $('ntRes').addEventListener('click',e=>{const b=e.target.closest('[data-ap]');if(!b)return;$('ntRes').hidden=true;q.value='';ntTab('apt');ntSel(b.dataset.ap,true);});
  document.addEventListener('click',e=>{if(!$('ntRes').hidden&&!e.target.closest('.ntsearch'))$('ntRes').hidden=true;});
  $('nt-apt').addEventListener('click',e=>{const b=e.target.closest('[data-na]');if(!b)return;const a=b.dataset.na;if(a==='edit'){NT.edit=true;NT.tok=recTok('apx',NT.sel);ntApt();}else if(a==='cancel'){NT.edit=false;ntApt();}else if(a==='save')ntAptSave();
    else if(a==='fr'||a==='to'){if(a==='fr'){NT.rf=NT.sel;if(NT.rt===NT.sel)NT.rt='';}else{NT.rt=NT.sel;if(NT.rf===NT.sel)NT.rf=NT.org!==NT.sel?NT.org:'';}ntTab('rt');ntRt();ntRedraw();}});
  const rt=$('nt-rt');rt.addEventListener('change',e=>{const t=e.target;if(t.id==='rtFr'||t.id==='rtTo'){NT[t.id==='rtFr'?'rf':'rt']=t.value.trim().toUpperCase();ntRt();ntRedraw();const o=aptOf(NT.rt);if(t.id==='rtTo'&&o&&o.lat!=null)ntFly(o.lat,o.lon,NT.z);}
    else if(t.id==='rpSpd'||t.id==='rpAdd'){const P=Object.assign({},DB.rng._p||{}),v=parseFloat(t.value);if(t.id==='rpSpd'){if(v>=300&&v<=1200)P.spd=Math.round(v);}else if(v>=0&&v<=180)P.add=Math.round(v);planSave('rng','_p',P);dirty();ntRt();}});
  rt.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.nr==='swap'){[NT.rf,NT.rt]=[NT.rt,NT.rf];ntRt();ntRedraw();}
    else if(t.dataset.nr==='save'){const old=Object.values(DB.rts).find(x=>!x.del&&x.fr===NT.rf&&x.to===NT.rt),id=old?old.id:'R'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);planSave('rts',id,{id,fr:NT.rf,to:NT.rt,st:$('rtSt').value,memo:$('rtMemo').value.trim()});dirty();ntRt();ntRedraw();}
    else if(t.dataset.rv){const x=DB.rts[t.dataset.rv];if(x){NT.rf=x.fr;NT.rt=x.to;ntRt();const o=aptOf(x.to);if(o&&o.lat!=null)ntFly(o.lat,o.lon,NT.z);else ntRedraw();}}
    else if(t.dataset.rd){const x=DB.rts[t.dataset.rd];if(x&&await ask(`검토 노선 ${x.fr}–${x.to}을(를) 삭제합니다. 정말 삭제하시겠습니까?`)){planSave('rts',x.id,Object.assign({},x,{del:1}));dirty();ntRt();ntRedraw();}}});
  const rg=$('nt-rg');rg.addEventListener('change',e=>{const t=e.target;if(t.id==='ntOrg'){NT.org=t.value;ntRedraw();const o=aptOf(NT.org);if(o&&o.lat!=null)ntFly(o.lat,o.lon,NT.z);}else if(t.id==='rgU'){u().rngU=t.value;dirty();ntRng();ntRedraw();}
    else if(t.id==='rgMg'){const v=parseFloat(t.value),P=Object.assign({},DB.rng._p||{});P.mg=v>=0&&v<=50?v:0;planSave('rng','_p',P);dirty();ntRng();ntRedraw();}
    else if(t.dataset.rn!=null||t.dataset.rk!=null){const box=t.closest('.ntty');ntRngSave(box);ntRng();}});
  rg.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.rg){NT.ty=t.dataset.rg;NT.mode='rg';$('ntMode').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v==='rg')));ntRng();ntRedraw();}
    else if(t.dataset.ra){const g=DB.rng[t.dataset.ra],r=(g&&g.r&&g.r.length?g.r.slice():['만석 기준','최대(연료 만재)','기타'].map(nm=>({nm,km:0})));r.push({nm:'',km:0});planSave('rng',t.dataset.ra,{r});dirty();ntRng();}});
  window.addEventListener('resize',()=>{if(!$('pNet').hidden)ntRedraw();});}
