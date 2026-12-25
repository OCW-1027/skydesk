/* ══════════ 3.142.0 홈 꾸미기(사장님 12/21 「Ground처럼 각자 변경 가능하게 · 여러 디자인」) ══════════
   사람마다: 상단 디자인 4(기본 · 노선망 · 오늘 타임라인 · 출발 안내판) · 강조 색 6 · 글자 크기 2 · 배치 2 · 현황 칸 · 오른쪽 상자 켜고 끄기 · 추천 구성 4.
   서버가 있으면 계정에 저장(ui — 어느 기기에서나 같음), 이 기기에도 바로 그리도록 사본. 서버가 없으면 이 기기에만 */
const HMD_DEF={hero:'base',acc:'blue',fs:'m',lay:'r',kpi:1,off:[]};
const HMD_HERO=[['base','기본'],['net','노선망'],['tl','오늘 타임라인'],['fid','출발 안내판']];
const HMD_ACC={blue:['#1d5fd6','파랑'],navy:['#1e3a8a','남색'],teal:['#0f766e','청록'],green:['#15803d','초록'],orange:['#c2410c','주황'],purple:['#6d28d9','보라']};
const HMD_PRE=[['기본 구성',{hero:'base',acc:'blue',fs:'m',lay:'r',kpi:1,off:[]}],['운항 · 운송 담당',{hero:'tl',acc:'blue',fs:'m',lay:'r',kpi:1,off:['시장 · 수요']}],['영업 · 기획 담당',{hero:'net',acc:'navy',fs:'m',lay:'r',kpi:1,off:['다음 3시간 출발']}],['공항 현장(크게)',{hero:'fid',acc:'teal',fs:'l',lay:'b',kpi:1,off:[]}]];
let HMD=null,HMD_T=0;
const hmdUid=()=>(typeof GS!=='undefined'&&GS.on&&GS.me&&GS.me.id)||'local';
function hmdGet(){const k='sdHome:'+hmdUid();if(HMD&&HMD._k===k)return HMD;let o=null;try{o=JSON.parse(localStorage.getItem(k)||'null');}catch(e){}
  HMD=Object.assign({},HMD_DEF,o||{},{_k:k,_srv:0});
  if(hmdUid()!=='local'&&!window.SD_DEMO){HMD._srv=1;gApi('GET','ui').then(r=>{if(!r||!r.ok||!r.v||HMD._k!==k||HMD._edited||hmdUid()!==k.slice(7))return;const v=r.v;if(JSON.stringify(hmdPlain(HMD))===JSON.stringify(Object.assign({},HMD_DEF,v)))return;Object.assign(HMD,HMD_DEF,hmdPlain({...HMD_DEF,...v}));hmdLocal();if(!$('pTodo').hidden)renderTodo();}).catch(()=>{});}
  return HMD;}
function hmdPlain(H){const o={};for(const k in HMD_DEF)o[k]=H[k];return o;}
function hmdLocal(){try{localStorage.setItem(HMD._k,JSON.stringify(hmdPlain(HMD)));}catch(e){}}
let hmdQueue=Promise.resolve();
function hmdSet(p){
  const H=hmdGet(),uid=hmdUid();Object.assign(H,p);H._edited=1;hmdLocal();clearTimeout(HMD_T);
  if(uid!=='local'&&!window.SD_DEMO)HMD_T=setTimeout(()=>{
    const v=hmdPlain(H);
    hmdQueue=hmdQueue.then(async()=>{
      if(H!==HMD||uid!==hmdUid())return;
      const r=await gApi('POST','ui',{uid,v});
      if(!r.ok&&uid===hmdUid())noticeMsg(tL('홈 설정이 계정에 저장되지 않았습니다.','Home settings were not synced.'),1);
    }).catch(()=>{});
  },600);
  renderTodo();
}
/* 화면에 반영: 상단 디자인 · 색 · 글자 · 배치 · 칸 */
function hmdAfter(st){const H=hmdGet(),pg=$('pTodo');if(!pg)return;pg.dataset.hero=H.hero;pg.style.setProperty('--hmacc',(HMD_ACC[H.acc]||HMD_ACC.blue)[0]);pg.classList.toggle('hmfs-l',H.fs==='l');pg.classList.toggle('hmlay-b',H.lay==='b');
  const sk=$('hxSky'),lg=document.querySelector('.lgimg');if(sk&&lg&&!sk.getAttribute('src')&&H.hero==='base'){sk.src=lg.dataset.src||lg.src;sk.onload=()=>{sk.hidden=false;};}   /* 3.177.0 기본 디자인: 뜻 없던 점선 대신 관제탑에서 본 공항 사진(로그인 화면과 같은 그림). 못 받으면 남색 바탕만 */
  const k=$('hmKpi');if(k)k.hidden=!H.kpi;
  const bt=document.querySelector('#pTodo .hxbtns');if(bt&&!$('hmDeco')){const b=document.createElement('button');b.className='btn';b.id='hmDeco';b.type='button';b.textContent='홈 꾸미기';b.addEventListener('click',hmdOpen);bt.insertBefore(b,bt.querySelector('.chk'));}
  const off=new Set(H.off||[]);document.querySelectorAll('#hmSide > .hmbox').forEach(x=>{const t=hmdBoxT(x);x.hidden=!!t&&off.has(t);});
  const cov=document.querySelector('#pTodo .hxcov');if(!cov)return;let v=$('hxVis');if(!v){v=document.createElement('div');v.id='hxVis';v.className='hxvis';cov.appendChild(v);}
  const A=hmArea(),allowed=H.hero==='base'||A.ops||(H.hero==='net'&&(A.sal||A.pln));
  if(!allowed){v.replaceChildren();v.hidden=true;pg.dataset.hero='base';if(!$('hmdPanel').hidden)hmdDraw();return;}
  try{v.innerHTML=H.hero==='net'?hmdNet(st):H.hero==='tl'?hmdTl(st):H.hero==='fid'?hmdFid(st):'';}catch(e){v.innerHTML='';}v.hidden=H.hero==='base';
  if(!$('hmdPanel').hidden)hmdDraw();}
function hmdBoxT(x){const h=x.querySelector('h4');if(!h)return '';if(!h.dataset.k){let t='';for(const n of h.childNodes){if(n.nodeType===3)t+=n.data;else break;}h.dataset.k=t.trim();}return h.dataset.k;}
const hmdHm=(mi,ap)=>hm(mi,sOff(ap,mi)).replace(/^(\d\d)(\d\d)$/,'$1:$2');
function hmdDay(st){
  const now=Math.floor(Date.now()/60000),hub=st||hmdHub(now),off=sOff(hub,now),d=Math.floor((now+off)/1440);
  const d0=l2u(stz(hub),d,0),end=l2u(stz(hub),d+1,0);
  const L=genLegs(d0,end).filter(l=>!l.cnl&&l.kind!=='F'&&l.from===hub&&l.dep>=d0&&l.dep<end&&!(lvMode()&&LV.recs[l.id]?.st==='CNL'));
  return {now,hub,off,d0,L};
}
function hmdHub(now){
  const c={};for(const l of genLegs(now,now+720))
    if(!l.cnl&&l.kind!=='F'&&l.dep>=now&&l.dep<now+720&&!(lvMode()&&LV.recs[l.id]?.st==='CNL'))c[l.from]=(c[l.from]||0)+1;
  return Object.keys(c).sort((a,b)=>c[b]-c[a]||a.localeCompare(b))[0]||'ICN';
}
function hmdLate(l){if(!(typeof lvMode==='function'&&lvMode()))return 0;const o=LV.recs[l.id];return o?(o.st==='CNL'?0:lvDelay(o)):0;}
/* 노선망: 담당 공항(없으면 가장 많이 출발하는 공항)에서 오늘 나가는 노선. 방향은 실제 방위, 거리는 제곱근으로 줄여 가까운 노선도 보이게 */
function hmdNet(st){const D=hmdDay(st),hub=D.hub,h=aptLL(hub);const noMap=`<p class="hxvnote">${esc(hub)} · ${tL('공항 좌표 없음','Coordinates unavailable')}</p>`;if(!h)return noMap;const dst={};D.L.filter(l=>l.from===hub).forEach(l=>{(dst[l.to]=dst[l.to]||[]).push(l);});
  const K=Object.keys(dst).filter(k=>aptLL(k)).sort((a,b)=>dst[b].length-dst[a].length).slice(0,14);if(!K.length)return D.L.length?noMap:`<p class="hxvnote">${esc(hub)}에서 오늘 출발하는 노선이 없습니다.</p>`;
  const W=640,Hh=250,cx=W*0.5,cy=Hh*0.48,P=K.map(k=>{const a=aptLL(k),dx=(a[1]-h[1])*Math.cos(h[0]*Math.PI/180),dy=a[0]-h[0];return {k,dx,dy,d:Math.hypot(dx,dy)||1};}),dm=Math.max(...P.map(p=>p.d));
  P.forEach(p=>{p.a=Math.atan2(p.dy,p.dx);p.r=0.38+0.62*Math.sqrt(p.d/dm);});P.sort((a,b)=>a.a-b.a);   /* 같은 방향(일본 등)에 몰린 노선은 각도를 벌려 글자가 겹치지 않게 */
  const ms=Math.min(0.42,2*Math.PI/Math.max(P.length,1)*0.8);for(let it=0;it<60;it++){let mv=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],gap=((b.a-a.a)+2*Math.PI)%(2*Math.PI)||2*Math.PI;if(P.length>1&&gap<ms){const d=(ms-gap)/2;a.a-=d;b.a+=d;mv=1;}}if(!mv)break;}
  P.forEach(p=>{p.x=cx+Math.cos(p.a)*p.r*W*0.42;p.y=cy-Math.sin(p.a)*p.r*Hh*0.4;});
  for(let it=0;it<80;it++){let mv=0;for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i],b=P[j],dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(dx)<64&&Math.abs(dy)<20){const push=(20-Math.abs(dy))/2+0.5,sg=dy>=0?1:-1;a.y-=push*sg;b.y+=push*sg;mv=1;}}   /* 화면에서 글자가 겹치면 위아래로 벌림 */
    P.forEach(p=>{p.y=Math.max(12,Math.min(Hh-10,p.y));p.x=Math.max(30,Math.min(W-60,p.x));});if(!mv)break;}
  const nx=D.L.filter(l=>l.from===hub&&l.dep>=D.now).sort((a,b)=>a.dep-b.dep)[0],cur=nx?nx.to:'';
  const arc=p=>{const mx=(cx+p.x)/2,my=(cy+p.y)/2,nx2=-(p.y-cy),ny=p.x-cx,len=Math.hypot(nx2,ny)||1,b=Math.min(40,len*0.18);return `M${cx.toFixed(1)} ${cy.toFixed(1)} Q${(mx+nx2/len*b).toFixed(1)} ${(my+ny/len*b).toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;};
  return `<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${esc(hub)} 출발 노선 ${K.length}개"><g fill="none" stroke="var(--hmacc)" stroke-opacity=".38" stroke-width="1.5">${P.filter(p=>p.k!==cur).map(p=>`<path d="${arc(p)}"/>`).join('')}</g>${cur?P.filter(p=>p.k===cur).map(p=>`<path d="${arc(p)}" fill="none" stroke="var(--hmacc)" stroke-width="2.6"/>`).join(''):''}
    <circle cx="${cx}" cy="${cy}" r="13" fill="none" stroke="var(--hmacc)" stroke-opacity=".22" stroke-width="6"/><circle cx="${cx}" cy="${cy}" r="6" fill="var(--hmacc)"/>
    ${P.map(p=>`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#fff" stroke="var(--hmacc)" stroke-width="2"/><text x="${(p.x+(p.x<cx?-7:7)).toFixed(1)}" y="${(p.y+4).toFixed(1)}" text-anchor="${p.x<cx?'end':'start'}" class="hxvc">${p.k}${dst[p.k].length>1?`<tspan class="hxvn"> ×${dst[p.k].length}</tspan>`:''}</text>`).join('')}
    <text x="${cx}" y="${cy-18}" text-anchor="middle" class="hxvc hxvh">${esc(hub)}</text></svg>${nx?`<p class="hxvnote"><b class="mono">${esc(nx.fn)}</b> ${esc(hub)}–${esc(nx.to)} · 다음 출발 <span class="mono">${hmdHm(nx.dep,hub)}</span></p>`:''}`;}
/* 오늘 타임라인: 현지 시각 시간대별 출발 편수(지난 시간은 진하게), 위 숫자는 지연 편, 지금 표시 */
function hmdTl(st){const D=hmdDay(st),B=Array(24).fill(0),Lt=Array(24).fill(0);let done=0,late=0;
  D.L.forEach(l=>{const hh=Math.floor((l.dep+sOff(D.hub,l.dep))/60)%24;if(hh<0||hh>23)return;B[hh]++;const d=hmdLate(l);if(d>=otpMin()){Lt[hh]++;late++;}if(l.dep<D.now)done++;});
  const mx=Math.max(1,...B),nh=((D.now+D.off)%1440)/60,pct=Math.min(100,Math.max(0,nh/24*100));
  return `<p class="hxvnote">${esc(D.hub)} ${tL('출발','departures')} ${D.L.length} · ${tL('예정 시각 경과','Past scheduled time')} <b>${done}</b> · ${tL('남음','Remaining')} <b>${D.L.length-done}</b>${lvMode()?` · ${tL('지연','Delayed')} <b class="hxlate">${late}</b>`:''}</p>
    <div class="hxtl" role="img" aria-label="시간대별 출발 편수">${B.map((n,i)=>`<div class="hxtb${i<Math.floor(nh)?' done':''}" title="${String(i).padStart(2,'0')}시 ${n}편${Lt[i]?' · 지연 '+Lt[i]:''}"><i style="height:${Math.max(2,Math.round(n/mx*100))}%"></i>${Lt[i]?`<b>${Lt[i]}</b>`:''}</div>`).join('')}<span class="hxnow" style="left:${pct.toFixed(1)}%"><em${pct>60?' style="left:auto;right:6px"':''}>지금 ${hmdHm(D.now,D.hub)}</em></span></div>
    <div class="hxtx"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>`;}
/* 출발 안내판: 다음 출발 6편(현지 시각 · 실시간이면 지연 · 결항) */
function hmdFid(st){const now=Math.floor(Date.now()/60000),L=genLegs(now,now+600).filter(l=>l.kind!=='F'&&l.dep>=now&&l.dep<now+600&&(!st||l.from===st)).sort((a,b)=>a.dep-b.dep).slice(0,6);
  const S=l=>{const o=lvMode()&&LV.recs[l.id];if(l.cnl||o?.st==='CNL')return [tL('결항','Cancelled'),'x'];
    const d=hmdLate(l);if(d>=otpMin())return [tL('지연 +'+d+'분','Delayed +'+d+' min'),'w'];
    return [o&&LVS[o.st]?tL(LVS[o.st],({BRD:'Boarding',GCL:'Gate closed',DLY:'Delayed',DEP:'Departed',ARR:'Arrived',DIV:'Diverted'})[o.st]||'Scheduled'):tL('예정','Scheduled'),'g'];};
  return `<div class="hxfid"><div class="hxfh"><b>다음 출발</b><span class="mono">${hmdHm(now,st||hmdHub(now))} 현지</span></div>${L.length?L.map(l=>{const s=S(l);return `<div class="hxfr"><span class="mono t">${hmdHm(l.dep,l.from)}</span><span class="mono f">${esc(l.fn)}</span><span class="mono r">${esc(l.from)} → ${esc(l.to)}</span><span class="s ${s[1]}">${esc(s[0])}</span></div>`;}).join(''):'<p class="hxfe">10시간 안에 출발하는 편이 없습니다.</p>'}</div>`;}
/* 홈 꾸미기 창 */
function hmdOpen(){const p=$('hmdPanel');p.hidden=!p.hidden;if(!p.hidden){hmdDraw();p.scrollIntoView({block:'nearest'});}}
function hmdDraw(){const H=hmdGet(),p=$('hmdPanel'),c=(k,v,l,cur)=>`<button type="button" class="hxchip" data-hmd="${k}" data-v="${esc(v)}" aria-pressed="${cur}">${l}</button>`;
  const A=hmArea(),can=k=>k==='base'||A.ops||(k==='net'&&(A.sal||A.pln));
  const boxes=[...document.querySelectorAll('#hmSide > .hmbox')].map(hmdBoxT).filter(Boolean),off=new Set(H.off||[]);
  p.innerHTML=`<div class="hmdhd"><h3>홈 꾸미기</h3><span class="msg">${hmdUid()!=='local'&&!window.SD_DEMO?'내 계정에 저장되어 어느 기기에서나 같습니다.':'이 기기에 저장됩니다.'}</span><button type="button" class="btn sm" data-hmd="x">닫기</button></div>
    <div class="hmdrow"><b>추천 구성</b><div class="hmdc">${HMD_PRE.map(([n,p],i)=>can(p.hero)?c('pre',i,n,false):'').join('')}</div></div>
    <div class="hmdrow"><b>상단 디자인</b><div class="hmdc">${HMD_HERO.filter(([k])=>can(k)).map(([k,n])=>c('hero',k,n,(can(H.hero)?H.hero:'base')===k)).join('')}</div></div>
    <div class="hmdrow"><b>강조 색</b><div class="hmdc">${Object.keys(HMD_ACC).map(k=>c('acc',k,`<i class="hmdsw" style="background:${HMD_ACC[k][0]}"></i>${HMD_ACC[k][1]}`,H.acc===k)).join('')}</div></div>
    <div class="hmdrow"><b>글자 크기</b><div class="hmdc">${c('fs','m','보통',H.fs!=='l')}${c('fs','l','크게',H.fs==='l')}</div></div>
    <div class="hmdrow"><b>배치</b><div class="hmdc">${c('lay','r','오른쪽에 상자',H.lay!=='b')}${c('lay','b','아래로 이어서',H.lay==='b')}</div></div>
    <div class="hmdrow"><b>칸</b><div class="hmdc">${c('kpi','1','현황 칸',!!H.kpi)}${boxes.map(t=>c('box',t,esc(t),!off.has(t))).join('')}</div></div>
    <div class="hmdft"><button type="button" class="btn sm" data-hmd="reset">처음 모양으로</button></div>`;}
document.addEventListener('click',e=>{const b=e.target.closest('[data-hmd]');if(!b||!b.closest('#hmdPanel'))return;const a=b.dataset.hmd,v=b.dataset.v,H=hmdGet();
  if(a==='x'){$('hmdPanel').hidden=true;return;}
  if(a==='pre'){const P=HMD_PRE[+v];if(P)hmdSet(JSON.parse(JSON.stringify(P[1])));return;}
  if(a==='reset'){hmdSet(JSON.parse(JSON.stringify(HMD_DEF)));return;}
  if(a==='kpi'){hmdSet({kpi:H.kpi?0:1});return;}
  if(a==='box'){const s=new Set(H.off||[]);s.has(v)?s.delete(v):s.add(v);hmdSet({off:[...s]});return;}
  if(['hero','acc','fs','lay'].includes(a))hmdSet({[a]:v});});
