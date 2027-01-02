/* ── 인쇄: 바차트 · 지점 일일 운항표 · 영업 요약 ── */
const MM=96/25.4,PMG=8,PAPER={A4L:[297,210,'A4 landscape','A4 가로'],A3L:[420,297,'A3 landscape','A3 가로'],A4P:[210,297,'A4 portrait','A4 세로']};
const pr={kind:'chart',R:null,t:null};
const prO=()=>{const U=u();return U.pr=Object.assign({paper:'A4L',dpp:1,rh:'m',skip:0,sPaper:'A4L',sFmt:'time',sBk:1,sGrp:1,sCt:1,dRev:0,dAll:0},U.pr);};
const nowTxt=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes());};
const dTxt=d=>d+' ('+DOWK[isoDow(dnum(d))]+')';
const DISC='업무 참고용 보조 자료이며 공식 운항 · 예약 시스템의 내용이 아닙니다. © ac-note.com';
const PKIND={chart:'바차트',stn:'지점 일일 운항표',dash:'영업 요약'};

/* 1) 바차트: 날짜 묶음 × 기재 줄을 쪽 단위로 나눠 그림 */
function prChart(){
  const O=prO(),U=u(),P=PAPER[O.paper==='A3L'?'A3L':'A4L'],pw=Math.floor((P[0]-2*PMG)*MM),ph=Math.floor((P[1]-2*PMG)*MM)-3;
  const start=$('prStart').value||U.start,days=Math.max(1,Math.min(31,+$('prDays').value||U.days)),dpp=+O.dpp>0?Math.min(+O.dpp,days):days;
  const hw=96,TW=pw-hw-2,AX=57,HD=34,GH=15,FT=30,BH=ph-HD-AX-FT-6,RH={l:30,m:20,s:16};
  const keep={sel,swap};sel=null;swap=null;let chg=0;const out=[],z=zone(),fR=U.fR,pass=l=>!fR||fR.indexOf(rkey(l))>=0;
  const zl=esc(zlabel()),vname=curView?` · 마이 바차트 「${esc(curView)}」`:(U.fT||fR||U.hide.length)?' · 일부 기재 · 노선만 표시':'';
  for(let c=0;c<days;c+=dpp){
    const nd=Math.min(dpp,days-c),d0=dnum(start)+c;
    ws=l2u(z,d0,0);H=nd*1440;we=ws+H;legs=genLegs(ws-LOOK,we);if(U.autoAsg&&autoAssign(legs).n)chg=1;
    const pph=TW/(nd*24);ppm=pph/60;W=TW;V=validate(legs,ws,we);
    const off=zoneOff(z,ws+H/2),step=pph>=30?1:pph>=17?2:pph>=9?3:pph>=5?6:pph>=2.6?12:24;
    const vis=legs.filter(l=>l.arr>ws&&l.dep<we),byT={};
    vis.forEach(l=>{const k=(l.tail&&l.tail!=='TRAY'&&tailById(l.tail))?l.tail:'TRAY';(byT[k]=byT[k]||[]).push(l);});
    const sm=step*60,bg=`background-size:${step*pph}px 100%;background-position-x:${px(ws+(((-ws)%sm)+sm)%sm)}px`;
    // 그릴 기재
    const groups=[];let nRow=0;
    for(const g of GROUPS){if(U.hide.indexOf(g)>=0)continue;let ts=DB.tails.filter(t=>t.type===g&&(!U.fT||U.fT.indexOf(t.id)>=0));if(fR&&!U.dim)ts=ts.filter(t=>(byT[t.id]||[]).some(pass));
      if(O.skip)ts=ts.filter(t=>(byT[t.id]||[]).some(l=>U.dim||pass(l))||DB.blocks.some(b=>b.tail===t.id&&b.e>ws&&b.s<we));
      if(ts.length){groups.push([g,ts]);nRow+=ts.length;}}
    const tr=(byT.TRAY||[]).filter(l=>pass(l)||U.dim).sort((a,b)=>a.dep-b.dep),lanes=[],lane=[];
    for(const l of tr){let k=lanes.findIndex(e=>e<=l.dep);if(k<0){k=lanes.length;lanes.push(0);}lanes[k]=l.arr+5;lane.push(k);}
    // 쪽 나누기: 높이만으로 먼저 나눠 보고(묶음 이름만 장 끝에 남지 않게), 줄 높이가 정해지면 그림
    const desc=[];groups.forEach(([g,ts])=>{desc.push({k:'g',g,ts});ts.forEach(t=>desc.push({k:'t',t,g,ts}));});if(tr.length)desc.push({k:'g',tray:1},{k:'tr'});
    const nlOf=rh=>Math.min(lanes.length,Math.max(1,Math.floor((BH-GH-4)/rh))),hOf=(d,rh)=>d.k==='g'?GH:d.k==='t'?rh+1:nlOf(rh)*rh+4;
    const split=rh=>{const pgs=[];let cur=[],hh=0;desc.forEach((d,i)=>{let need=hOf(d,rh);if(d.k==='g'&&desc[i+1])need+=hOf(desc[i+1],rh);
      if(cur.length&&hh+need>BH){pgs.push(cur);cur=[];hh=0;if(d.k==='t'){cur.push({k:'g',g:d.g,ts:d.ts,cont:1});hh+=GH;}}cur.push(d);hh+=hOf(d,rh);});if(cur.length)pgs.push(cur);return pgs;};
    let rh=RH[O.rh]||20;
    if(O.rh==='f'){rh=12;out:for(let k=1;k<=6;k++)for(let r=30;r>=13;r--)if(split(r).length<=k){rh=r;break out;}}   // 가장 적은 장 수 안에서 가장 큰 줄 높이
    const one=rh<28?{one:1}:{},nl=nlOf(rh);
    const draw=d=>{if(d.k==='t')return tailRow(d.t,byT,vis,pass,off,bg,one);
      if(d.k==='g'&&!d.tray){const T=TYPES[d.g];return `<div class="grow"><div class="gl">${T.name} <span class="mono">(${T.code})</span> <small>· ${d.ts.length}대${d.cont?' · 앞 장에서 이어짐':''}</small></div></div>`;}
      let trh='',cut=0;tr.forEach((l,i)=>{if(lane[i]>=nl){cut++;return;}if(d.k==='tr')trh+=barHTML(l,off,{tray:1,top:2+lane[i]*rh,dim:!pass(l),prn:1,one:one.one});});
      if(d.k==='g')return `<div class="grow"><div class="gl">미배정 <small>· ${tr.length}편${cut?` (공간이 부족해 ${cut}편은 표시하지 못했습니다)`:''}</small></div></div>`;
      return `<div class="row tray" style="height:${nl*rh+3}px"><div class="rhead"><span class="l1"><span class="reg">미배정</span></span></div><div class="track" style="width:${W}px;${bg}">${trh}</div></div>`;};
    const pgs=split(rh).map(pg=>pg.map(draw));if(!pgs.length)pgs.push(['<div class="pempty">이 기간 · 이 조건에 표시할 기재가 없습니다.</div>']);
    let ov='';for(let b=ws+(((-ws)%1440)+1440)%1440;b<we;b+=1440)if(b>ws)ov+=`<div class="vline" style="left:${px(b)}px"></div>`;
    if(off!==0)for(let b=ws+(((-(ws+off))%1440)+1440)%1440;b<we;b+=1440)if(b>ws)ov+=`<div class="vline loc" style="left:${px(b)}px"></div>`;
    const axh=`<div class="axis"><div class="corner"><div>UTC</div><div class="lt">LT ${zl} <small>${U.tz==='UTC'?'':offTxt(off)}</small></div></div><div class="axtrack" style="width:${W}px"><div class="ltband"></div>${axis(0,0,14,step)}${axis(off,42,28,step)}</div></div>`;
    const inw=vis.filter(l=>l.dep>=ws&&l.dep<we&&pass(l)),nOn=inw.filter(l=>!l.cnl&&l.tail&&l.tail!=='TRAY').length,nCn=inw.filter(l=>l.cnl).length,nTr=inw.filter(l=>!l.cnl&&(!l.tail||l.tail==='TRAY')).length;
    const smp=U.view==='sales'&&vis.some(l=>{const r=salesRec(l);return r&&r.smp;});
    const d1=dstr(d0),d2=dstr(d0+nd-1),rng=nd===1?dTxt(d1):`${dTxt(d1)} ~ ${d2.slice(5)} (${DOWK[isoDow(d0+nd-1)]})`;
    const meta=`${U.view==='sales'?'영업 보기 · '+METRICS[U.metric][0]:'스케줄 보기'} · 시간축: 위 UTC${U.tz==='UTC'?'':` / 아래 ${zl} 현지 시각(${offTxt(off)})`} · 바 안 시각: ${U.tz==='UTC'||U.tmode==='utc'?'UTC':U.tmode==='sel'?zl+' 현지':'각 공항 현지'}${vname}`;
    pgs.forEach((rows,pi)=>out.push({rng,meta,smp,cnt:`운항 ${nOn}편${nCn?` · 결항 ${nCn}`:''}${nTr?` · 미배정 ${nTr}`:''}`,sub:pgs.length>1?` · 기재 ${pi+1}/${pgs.length}장`:'',
      body:`<div class="pc ${rh>=28?'two':'one'}${rh<15?' tiny':''}" style="--hw:${hw}px;--rh:${rh}px;width:${hw+W}px">${axh}<div class="body"><div class="overlay" style="width:${W}px">${ov}</div>${rows.join('')}</div></div>`}));
  }
  sel=keep.sel;swap=keep.swap;if(chg)dirty();refresh();   // 화면용 값으로 되돌림
  const lg=legendHTML(1),nt=nowTxt();
  return {fixed:1,paper:P,n:out.length,msg:out.length>40?`페이지 수가 많습니다(${out.length}페이지). 일수를 줄이거나 「한 장에 담을 일수」 · 「줄 높이」를 변경해 보세요.`:'',
    html:out.map((p,i)=>`<div class="pp" style="width:${P[0]}mm;height:${P[1]}mm;padding:${PMG}mm"><div class="pph two"><div><b>기재운용 바차트</b><span class="d">${p.rng}${p.sub}</span><span>${p.cnt}</span>${p.smp?'<span class="w">※ 예약 수치에 예시값이 섞여 있습니다</span>':''}<span class="r">인쇄 ${nt} · ${i+1} / ${out.length}페이지</span></div><div class="m">${p.meta}</div></div>${p.body}<div class="ppf plg">${lg}<span class="dz">${DISC}</span></div></div>`).join('')};
}

/* 2) 지점 일일 운항표: 표가 길면 쪽이 자동으로 넘어가고 제목 행이 되풀이됨 */
function prBkOf(l){const e=enteredRec(l);if(e&&e.b!=null)return e.b;if(l.kind==='C'){const r=salesRec(l);return r&&!r.smp&&r.b!=null?r.b:null;}return null;}
function prStn(){
  const O=prO(),st=$('prStn').value,P=PAPER[O.sPaper==='A4P'?'A4P':'A4L'];if(!DB.stn[st])return {paper:P,html:'',err:'지점을 선택해 주세요.'};
  const day=$('prDay').value||today(),nd=Math.max(1,Math.min(7,+$('prSDays').value||1)),z=stz(st),d0=dnum(day),a=l2u(z,d0,0),b=l2u(z,d0+nd,0),C=DB.cfg.cnt,nt=nowTxt();
  const L=genLegs(a-LOOK,b+LOOK);let chg=0;if(u().autoAsg&&autoAssign(L).n)chg=1;
  const byT={};L.forEach(l=>{if(!l.cnl&&l.tail&&l.tail!=='TRAY'&&tailById(l.tail))(byT[l.tail]=byT[l.tail]||[]).push(l);});for(const k in byT)byT[k].sort((x,y)=>x.dep-y.dep);
  const ld=t=>dstr(Math.floor((t+sOff(st,t))/1440)),ck=t=>{const s=hm(t,sOff(st,t));return s.slice(0,2)+':'+s.slice(2);};
  const dmk=(t,D)=>{const x=dnum(ld(t))-dnum(D);return x===0?'':` <small>${x===-1?'전날':x===1?'다음 날':ld(t).slice(5)}</small>`;};
  const ap=c=>`<span class="mono">${c}</span> ${esc((DB.stn[c]||{}).n||'')}`,tl=l=>(l.tail&&l.tail!=='TRAY'&&tailById(l.tail))||null;
  const fnc=l=>`<b class="mono">${esc(l.fn)}</b>${l.kind&&l.kind!=='S'?` <span class="kdtag k${l.kind}">${KSHORT[l.kind]}</span>`:''}`;
  const grp=l=>{const g=grpSum(l);return g.n?`${g.tot}석${g.nn?` · <b class="neg">노네임 ${g.nn}석</b> (${esc(g.nm.join(', '))})`:' · 명단 OK'}`:'';};
  const note=(l,k)=>{const x=[];if(l.cnl)x.push('<b class="neg">결항</b>');const dv=k==='A'?l.arr-l.arr0:l.dep-l.dep0;
    if(dv&&!l.cnl)x.push(`시각 변경 ${dv>0?'+':'−'}${Math.abs(dv)}분 (원래 ${ck(k==='A'?l.arr0:l.dep0)})`);
    if(l.tail0&&l.tail&&l.tail!=='TRAY'&&l.tail!==l.tail0)x.push(`기재 변경 (원래 ${esc(l.tail0)})`);
    if(l.kind&&l.kind!=='S')x.push(KIND[l.kind]+(l.cst==='Q'?' · 협의 중':'')+(l.cn?' · '+esc(l.cn):''));
    if(l.memo)x.push(esc(l.memo));return x.join(' / ');};
  const cnt=l=>{const dom=isDom(l);return l.cnl||l.kind==='F'?'':`${ck(l.dep-(dom?C.do:C.io))} ~ ${ck(l.dep-(dom?C.dc:C.ic))}`;};
  const both=(v,f)=>[v.a,v.d].filter(Boolean).map(l=>{const s=f(l,l===v.a?'A':'D');return s?(v.a&&v.d?`<span class="mono">${esc(l.fn)}</span> `:'')+s:'';}).filter(Boolean).join('<br>');
  const turn=O.sFmt==='turn',nB=O.sBk?1:0,nC=O.sCt?1:0,secs=[];
  const head=turn?`<thead><tr><th rowspan="2">기재</th><th rowspan="2">기종</th><th rowspan="2">좌석</th><th colspan="${3+nB}">도착</th><th rowspan="2">지상<br>시간</th><th colspan="${3+nB+nC}">출발</th>${O.sGrp?'<th rowspan="2">블록 · 인센티브</th>':''}<th rowspan="2">비고</th></tr><tr><th>편명</th><th>출발지</th><th>시각</th>${nB?'<th>예약</th>':''}<th>편명</th><th>목적지</th><th>시각</th>${nB?'<th>예약</th>':''}${nC?'<th>카운터 오픈 ~ 마감</th>':''}</tr></thead>`
    :`<thead><tr><th>시각</th><th>구분</th><th>편명</th><th>상대 공항</th><th>기재</th><th>기종</th><th>좌석</th>${nB?'<th>예약</th>':''}<th>연결편 · 지상시간</th>${nC?'<th>카운터 오픈 ~ 마감</th>':''}${O.sGrp?'<th>블록 · 인센티브</th>':''}<th>비고</th></tr></thead>`;
  const ncol=turn?11+2*nB+nC+(O.sGrp?1:0):9+nB+nC+(O.sGrp?1:0);
  for(let i=0;i<nd;i++){const D=dstr(d0+i);let nDp=0,nAr=0,nCn=0,pD=0,pA=0,eN=0,mN=0,nTm=0,nTl=0,rows='';const ev=[];L.forEach(l=>{if(l.from===st&&ld(l.dep)===D)ev.push({t:l.dep,k:'D',l});if(l.to===st&&ld(l.arr)===D)ev.push({t:l.arr,k:'A',l});});ev.sort((x,y)=>x.t-y.t||(x.k<y.k?-1:1));
    const count=(k,l,bk)=>{if(l.cnl){nCn++;return;}if(k==='A'?l.arr!==l.arr0:l.dep!==l.dep0)nTm++;if(l.tail0&&l.tail&&l.tail!=='TRAY'&&l.tail!==l.tail0)nTl++;if(k==='D')nDp++;else nAr++;if(bk!=null){if(k==='D')pD+=bk;else pA+=bk;eN++;}else if(l.kind!=='F')mN++;};
    if(turn){const vs=[],used=new Set();
      for(const k in byT){const ls=byT[k],t=tailById(k);ls.forEach((l,j)=>{
        if(l.to===st){const nx=ls[j+1]&&ls[j+1].from===st?ls[j+1]:null;vs.push({a:l,d:nx,t});used.add(l);if(nx)used.add(nx);}
        else if(l.from===st&&!(j>0&&ls[j-1].to===st)){vs.push({a:null,d:l,t});used.add(l);}});}
      L.forEach(l=>{if(used.has(l))return;if(l.to===st)vs.push({a:l,d:null,t:tl(l)});else if(l.from===st)vs.push({a:null,d:l,t:tl(l)});});   // 미배정 · 결항
      const onA=v=>v.a&&ld(v.a.arr)===D,onD=v=>v.d&&ld(v.d.dep)===D,key=v=>onA(v)?v.a.arr:v.d.dep;
      rows=vs.filter(v=>onA(v)||onD(v)).sort((x,y)=>key(x)-key(y)).map(v=>{const A=v.a,Dp=v.d,t=v.t,ba=A?prBkOf(A):null,bd=Dp?prBkOf(Dp):null;if(onA(v))count('A',A,ba);if(onD(v))count('D',Dp,bd);
        const one=A&&Dp?null:(A||Dp);
        return `<tr class="${one&&one.cnl?'cnl':''}"><td class="c mono">${t?esc(t.id):'미배정'}</td><td class="c">${t?TYPES[t.type].code:''}</td><td>${t?t.seats:(A||Dp).kind==='F'?'':seatsOf(A||Dp)}</td>`
          +(A?`<td class="c">${fnc(A)}</td><td class="c">${ap(A.from)}</td><td class="c mono tm">${ck(A.arr)}${dmk(A.arr,D)}</td>${nB?`<td>${ba==null?'':ba}</td>`:''}`:`<td class="c na" colspan="${3+nB}">${Dp&&t?'이 지점에서 출발(앞 편 없음)':''}</td>`)
          +`<td class="c mono">${A&&Dp?dur(Dp.dep-A.arr):''}</td>`
          +(Dp?`<td class="c">${fnc(Dp)}</td><td class="c">${ap(Dp.to)}</td><td class="c mono tm">${ck(Dp.dep)}${dmk(Dp.dep,D)}</td>${nB?`<td>${bd==null?'':bd}</td>`:''}${nC?`<td class="c mono">${cnt(Dp)}</td>`:''}`:`<td class="c na" colspan="${3+nB+nC}">${A&&t?'이어지는 출발 편 없음':''}</td>`)
          +`${O.sGrp?`<td class="l">${both(v,l=>grp(l))}</td>`:''}<td class="l">${both(v,note)}</td></tr>`;}).join('');}
    else{
      rows=ev.map(e=>{const l=e.l,t=tl(l),bk=prBkOf(l);count(e.k,l,bk);let cn='';const ls=t&&!l.cnl?byT[t.id]||[]:[],j=ls.indexOf(l);
        if(e.k==='A'&&j>=0&&ls[j+1]&&ls[j+1].from===st)cn=`${esc(ls[j+1].fn)} ${ck(ls[j+1].dep)}${dmk(ls[j+1].dep,D)} ${tL('출발 · 지상','dep. · ground')} ${dur(ls[j+1].dep-l.arr)}`;
        if(e.k==='D'&&j>0&&ls[j-1].to===st)cn=`${esc(ls[j-1].fn)} ${ck(ls[j-1].arr)}${dmk(ls[j-1].arr,D)} ${tL('도착 · 지상','arr. · ground')} ${dur(l.dep-ls[j-1].arr)}`;
        return `<tr class="${l.cnl?'cnl':''}"><td class="c mono tm">${ck(e.t)}</td><td class="c"><span class="ev ${e.k}">${e.k==='D'?'출발':'도착'}</span></td><td class="c">${fnc(l)}</td><td class="c">${ap(e.k==='D'?l.to:l.from)}</td><td class="c mono">${t?esc(t.id):'미배정'}</td><td class="c">${t?TYPES[t.type].code:''}</td><td>${l.kind==='F'?'':seatsOf(l)}</td>${nB?`<td>${bk==null?'':bk}</td>`:''}<td class="c">${cn}</td>${nC?`<td class="c mono">${e.k==='D'?cnt(l):''}</td>`:''}${O.sGrp?`<td class="l">${grp(l)}</td>`:''}<td class="l">${note(l,e.k)}</td></tr>`;}).join('');}
    const op=ev.filter(e=>!e.l.cnl),nn=v=>v.toLocaleString(),kp=[[tL('출발','Departures'),nn(nDp),tL('편',''),nB&&eN?tL(`예약 ${nn(pD)}명`,`${nn(pD)} booked`):''],[tL('도착','Arrivals'),nn(nAr),tL('편',''),nB&&eN?tL(`예약 ${nn(pA)}명`,`${nn(pA)} booked`):''],[tL('결항','Cancelled'),nn(nCn),tL('편',''),'',nCn?'ng':''],[tL('시각 변경','Retimed'),nn(nTm),tL('편',''),''],[tL('기재 변경','Aircraft changes'),nn(nTl),tL('편',''),''],[tL('첫 편 ~ 마지막 편','First to last flight'),op.length?`${ck(op[0].t)} ~ ${ck(op[op.length-1].t)}`:'–','',tL('현지 시각','Local time')]];
    const sum=`<div class="pskp" data-noi18n>${kp.map(([t,v,u,x,c])=>`<div><span>${t}</span><b${c?` class="${c}"`:''}>${v}<i>${u}</i></b>${x?`<small>${x}</small>`:''}</div>`).join('')}</div>`;
    secs.push(`<section class="pday"><div class="psb"><b>Liberaura Works</b><span data-noi18n>${tL(`인쇄 ${nt}`,`Printed ${nt}`)}${u().me?' · '+esc(u().me):''}</span></div><div class="psh"><p>지점 일일 운항표</p><h2><span class="mono">${st}</span> ${esc(DB.stn[st].n)} <span>${dTxt(D)}</span></h2></div>${sum}<table class="ptb">${head}<tbody>${rows||`<tr><td class="c" colspan="${ncol}">이 날짜에 이 지점을 출발 · 도착하는 편이 없습니다.</td></tr>`}</tbody></table><div class="pnote"><span data-noi18n>${tL(`시각은 모두 ${st} 현지 시각(${offTxt(sOff(st,l2u(z,d0+i,720)))})입니다.`,`All times are ${st} local time (${offTxt(sOff(st,l2u(z,d0+i,720)))}).`)}${nB&&mN?tL(` 예약 입력 ${eN}편, 미입력 ${mN}편입니다.`,` Bookings entered for ${eN} flights, not entered for ${mN}.`):''}</span> ${DISC}${nC?' 카운터 오픈 · 마감은 「지점 현황」에 입력한 기준(출발 몇 분 전)으로 계산한 값입니다.':''}${nB?' 예약 수는 직접 입력한 값만 표시하고, 미입력 편은 비워 둡니다.':''}</div></section>`);}
  if(chg){dirty();refresh();}
  return {fixed:0,paper:P,no:`${st} ${day}${nd>1?` ~ ${dstr(d0+nd-1)}`:''}`,html:`<div class="pf ps" style="width:${P[0]}mm;min-height:${P[1]}mm;padding:9mm ${PMG}mm">${secs.join('')}</div>`};
}

/* 3) 영업 요약 1장(+ 원하면 표 전체) */
function prDash(){
  const O=prO(),D=u().ds,P=PAPER.A4L,rv=canRev()&&!!O.dRev,nt=nowTxt();if(D.span==null)D.span='30';
  const X=dsLegs(D),L=X.L,gk=D.grp||'route',G=dashAgg(L,dsKeyFn(gk,D.stn||'')),T=G.tot,Vt=aggV(T);
  const GL={route:'노선별',stn:'상대 공항별',fn:'편별',type:'기종별',dow:'요일별',week:'출발 주별',month:'출발 월별',kind:'운항 구분별'},CL={'':'전체 노선',dom:'국내선',int:'국제선',lh:'장거리(7시간 이상)',sch:'정기편만',ns:'부정기 · 전세만'};
  const cond=`출발 ${X.fa} ~ ${X.fb} (${X.days}일) · ${D.stn?D.stn+' '+esc((DB.stn[D.stn]||{}).n||'')+' 노선':'전체 공항'} · ${CL[D.cat||'']} · ${GL[gk]}`;
  const src=T.smp?`<span class="w">※ 예약 미입력 ${T.smp.toLocaleString()}편은 예시값으로 계산했습니다</span>`:T.n&&!T.ent?'<span class="w">※ 입력된 예약 자료가 없습니다</span>':'<span>입력 자료 기준</span>';
  const k=(c,bv,s)=>`<div class="${c}"><b>${bv}</b><span>${s}</span></div>`,rd=v=>v==null?null:Math.round(v);
  const kp=k('',T.n.toLocaleString()+'편','운항 편')+k('',num(T.seats)+'석','공급석')+k('',num(T.b)+'명','예약')+k('',pct(Vt.lf),'예약률')+k('',T.seats?num(Vt.left)+'석':'–','잔여석')+k('',T.b?sgn(T.pu)+'명':'–','7일 예약 증감')
    +k(rd(Vt.tgd)<0?'bad':rd(Vt.tgd)>0?'good':'',Vt.tgd==null?'–':sgn(Vt.tgd)+'%p','목표 대비')+k(Vt.yoy!=null&&Vt.yoy<0?'bad':'',Vt.yoy==null?'–':sgn(Vt.yoy)+'%','전년 대비')
    +(rv?k('',Vt.fare==null?'–':won(Vt.fare)+'원','평균운임')+k('',T.rev||T.anc?eok(T.rev+T.anc):'–','매출(여객+부가)'):'')
    +k(T.gn?'bad':'',num(T.gt)+' · '+num(T.gn)+'석','블록·인센티브 · 노네임')+k('',Vt.entp==null?'–':Math.round(Vt.entp)+'%','입력률');
  const C=[['편수',r=>r.n,num],['공급석',r=>r.seats,num],['예약',r=>r.b,num],['예약률',r=>aggV(r).lf,pct],['잔여석',r=>r.seats?r.seats-r.b:null,num],['목표',r=>aggV(r).tg,pct],['목표 대비',r=>aggV(r).tgd,v=>v==null?'–':sgn(v)+'%p',1],['전년 대비',r=>aggV(r).yoy,v=>v==null?'–':sgn(v)+'%',1],['7일 예약 증감',r=>r.b?r.pu:null,v=>v==null?'–':sgn(v),1],['블록·인센(석)',r=>r.gt||null,num],['노네임(석)',r=>r.gn||null,num,2]];
  const milc=v=>v?(v/1e6).toLocaleString(undefined,{minimumFractionDigits:1,maximumFractionDigits:1}):'–';if(rv)C.push(['매출(백만원)',r=>r.rev+r.anc||null,milc]);C.push(['입력률',r=>aggV(r).entp,pct]);
  const CF=C.slice();if(rv)CF.splice(CF.length-1,0,['평균운임(원)',r=>aggV(r).fare,won],['석당 매출(원)',r=>aggV(r).rask,won]);CF.splice(CF.length-1,0,['탑승률(실적)',r=>aggV(r).flf,pct]);
  const byTime=['dow','week','month'].indexOf(gk)>=0,rows=G.rows.slice().sort(byTime?(x,y)=>x.k<y.k?-1:1:(x,y)=>y.seats-x.seats||(x.k<y.k?-1:1));
  const line=(cs,r)=>`<tr${r===T?' class="tot"':''}><td class="k">${esc(r.k)}</td>${cs.map(c=>{const v=c[1](r);return `<td class="${c[3]===1?(v<0?'neg':v>0?'pos':''):c[3]===2&&v?'neg':''}">${c[2](v)}</td>`;}).join('')}</tr>`;
  const tbl=(cs,rs)=>`<table class="ptb"><thead><tr><th>${GL[gk].replace('별','')}</th>${cs.map(c=>`<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${rs.length?line(cs,T):''}${rs.map(r=>line(cs,r)).join('')}</tbody></table>`;
  const ph=Math.floor((P[1]-2*PMG)*MM)-3,CH=178,BT=ph-34-52-(CH+34)-8-8-18,N=Math.max(3,Math.floor((BT-30-2*17)/17)),top=rows.slice(0,N);
  const A=dsAttn(L),it=(l,txt)=>`<li><span class="mono">${esc(l.fn)} ${l.from}–${l.to} ${l.date.slice(5)}</span><span>${txt}</span></li>`,na=Math.max(2,Math.floor((BT-30-3*20)/3/15)),
    al=(ttl,xs,f)=>`<h5>${ttl} <small>${xs.length}편</small></h5><ul>${xs.slice(0,na).map(f).join('')||'<li class="none">없습니다</li>'}</ul>`;
  const tg=X.days<=45?'day':X.days<=200?'week':'month',tG=dashAgg(L,dsKeyFn(tg,D.stn||'')).rows.sort((x,y)=>x.k<y.k?-1:1),big=G.rows.filter(r=>r.seats).sort((x,y)=>y.seats-x.seats).slice(0,9).sort((x,y)=>aggV(y).lf-aggV(x).lf),cv=curve(L);
  const lgd='<span class="lgd"><span><i class="sw"></i>예약률</span><span><i class="sw tick"></i>목표</span></span>';
  let html=`<div class="pp pd" style="width:${P[0]}mm;height:${P[1]}mm;padding:${PMG}mm"><div class="pph two"><div><b>영업 현황 요약</b><span class="d">${cond}</span><span class="r">기준 ${nt}${u().me?' · '+esc(u().me):''}${O.dAll?' · 1페이지(뒤에 표 전체)':''}</span></div><div class="m">${src} · 예약률 = 예약 ÷ 공급석 · 목표 대비 = 예약률 − 목표(%p) · 7일 예약 증감 = 7일 전 기록과의 차이</div></div>
    <div class="pk">${kp}</div>
    <div class="pg3"><div class="pcd"><h4>${{day:'출발일별',week:'출발 주별',month:'출발 월별'}[tg]} 예약률 ${lgd}</h4><div class="cv" id="prC1"></div></div><div class="pcd"><h4>${GL[gk]} 예약률${G.rows.length>9?' — 공급석이 많은 9개':''} ${lgd}</h4><div class="cv" id="prC2"></div></div><div class="pcd"><h4>예약 추이 — 기준일별 누적 기록</h4><div class="cv" id="prC3"></div></div></div>
    <div class="pg2" style="height:${BT}px"><div class="pcd"><h4>${GL[gk]} 집계${rows.length>N?` — ${byTime?'앞에서부터':'공급석이 많은'} ${N}개 (전체 ${rows.length}개)`:''}</h4>${tbl(C,top)}</div><div class="pcd patt"><h4>우선 확인 편</h4>${al('출발 3주 이내 · 예약률 60% 미만',A.low,x=>it(x[1],`${Math.round(x[0])}% · D-${x[3]}${x[2].smp?' (예시)':''}`))}${al('노네임 블록 · 명단 마감 임박',A.nn,x=>it(x[1],`노네임 ${x[2].nn}석 · D-${x[0]}`))}${al('예약이 좌석을 초과한 편',A.ov,x=>it(x[1],`+${x[0]}명${x[2].smp?' (예시)':''}`))}</div></div>
    <div class="ppf"><span class="dz">${DISC}</span></div></div>`;
  if(O.dAll)html+=`<div class="pf pdt" style="width:${P[0]}mm;padding:9mm ${PMG}mm"><div class="pph"><b>${GL[gk]} 집계 — 전체 ${rows.length}개</b><span class="d">${cond}</span><span class="r">기준 ${nt}</span></div>${tbl(CF,rows)}<div class="pnote">${T.smp?`※ 예약 미입력 ${T.smp.toLocaleString()}편은 예시값으로 계산했습니다. `:''}${DISC}</div></div>`;
  return {fixed:1,more:O.dAll?1:0,paper:P,n:1,html,after(){
    colChart($('prC1'),tG.map(r=>{const v=aggV(r);return {label:tg==='month'?r.k.slice(2):r.k.slice(5,10),v:v.lf,tg:v.tg,tip:''};}),CH);
    rowChart($('prC2'),big.map(r=>{const v=aggV(r);return {label:r.k,v:v.lf,tg:v.tg,tip:''};}));
    if(cv.pts.length<2||!cv.seats)$('prC3').innerHTML='<p class="pmsg">같은 편의 예약을 서로 다른 날짜에 두 번 이상 입력하면 그래프가 표시됩니다.</p>';else lineChart($('prC3'),cv,CH);
    $('prSheets').querySelectorAll('.hit').forEach(x=>x.remove());}};
}

/* 창 */
function prFit(){const v=$('prView'),sh=$('prSheets'),wr=$('prWrap');if($('prn').hidden)return;sh.style.transform='';const w=sh.offsetWidth,h=sh.offsetHeight,s=w?Math.min(1,(v.clientWidth-28)/w):1;
  sh.style.transform=s<1?`scale(${s})`:'';wr.style.width=Math.ceil(w*s)+'px';wr.style.height=Math.ceil(h*s)+'px';}
function prBuild(){const m=$('prMsg');let R;
  try{R=pr.kind==='stn'?prStn():pr.kind==='dash'?prDash():prChart();}catch(e){console.error(e);$('prSheets').innerHTML='';m.textContent='미리 보기를 생성하지 못했습니다: '+e.message;return;}
  pr.R=R;$('prSheets').innerHTML=R.html||'';if(R.after)R.after();
  $('prPage').textContent=`@page{size:${R.paper[2]};margin:9mm ${PMG}mm${R.no?` 13mm;@bottom-left{content:"Liberaura Works  ${R.no}";font:8pt sans-serif;color:#586679}@bottom-right{content:counter(page) " / " counter(pages);font:8pt sans-serif;color:#586679}`:''}}@page fx{size:${R.paper[2]};margin:0}`;
  $('prState').textContent=R.err||(PKIND[pr.kind]+' · '+R.paper[3]+(R.fixed?` · ${R.more?'요약 1페이지 + 표 전체':'모두 '+R.n+'페이지'}`:' · 페이지 나눔은 인쇄 창에서 확인'));
  m.textContent=R.msg||'';prFit();}
const prSoon=()=>{clearTimeout(pr.t);pr.t=setTimeout(prBuild,120);};
function prKind(v){pr.kind=v;$('prKind').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));['chart','stn','dash'].forEach(k=>$('prO-'+k).hidden=k!==v);
  if(v==='dash'){const D=u().ds;$('prRevW').hidden=!canRev();$('prDsCond').textContent='영업 대시보드에서 선택한 조건(기간 · 공항 · 노선 구분 · 집계 기준)을 그대로 적용합니다.';}
  $('prHint').textContent={chart:'현재 화면의 보기(스케줄 · 영업), 마이 바차트, 현지 시각 설정을 그대로 인쇄합니다. 바 안의 글자는 폭에 맞춰 줄어들므로, 편명과 시각까지 표시하려면 「1일씩」을 권장합니다.',stn:'조업사 · 공항 통보나 지점 브리핑용입니다. 매출은 포함하지 않습니다. 결항 · 시각 변경 · 기재 변경은 비고에 표시됩니다.',dash:'회의 자료용 한 장입니다. 표의 나머지 줄까지 필요하면 「표 전체를 뒷장에 추가」를 켜세요.'}[v];
  prBuild();}
function openPrn(kind,init){const U=u(),O=prO();init=init||{};
  if($('prn').hidden){
    $('prStart').value=U.start;const sd=$('prDays');sd.innerHTML=$('dDays').innerHTML;sd.value=String(U.days);
    $('prStn').innerHTML=$('enStn').innerHTML.replace(/<option value="">[^<]*<\/option>/,'');const ms=myStn(),s0=init.stn||(ms&&ms.length?ms[0]:$('stSel').value||(DB.stn[U.tz]?U.tz:''));if(DB.stn[s0])$('prStn').value=s0;
    $('prDay').value=init.day||today();$('prSDays').value='1';
    $('prDpp').value=String(O.dpp);$('prPaper').value=O.paper;$('prRh').value=O.rh;$('prSkip').checked=!!O.skip;$('prFmt').value=O.sFmt;$('prSPaper').value=O.sPaper;$('prBk').checked=!!O.sBk;$('prGrp').checked=!!O.sGrp;$('prCt').checked=!!O.sCt;$('prRev').checked=!!O.dRev;$('prAll').checked=!!O.dAll;}
  else{if(init.stn&&DB.stn[init.stn])$('prStn').value=init.stn;if(init.day)$('prDay').value=init.day;}
  $('prn').hidden=false;document.body.classList.add('pron');prKind(kind||pr.kind);}
function closePrn(){if($('prn').hidden)return;$('prn').hidden=true;document.body.classList.remove('pron');$('prSheets').innerHTML='';pr.R=null;dirty();}
function doPrint(){const m=$('prMsg');if(!pr.R||!pr.R.html){m.textContent=(pr.R&&pr.R.err)||'인쇄할 내용이 없습니다.';return;}
  let fired=false;const on=()=>{fired=true;};window.addEventListener('beforeprint',on,{once:true});
  try{window.print();}catch(e){}
  setTimeout(()=>{window.removeEventListener('beforeprint',on);if(!fired)m.textContent='이 화면에서는 인쇄 창을 열 수 없습니다. PC에 저장한 프로그램 파일(.html)을 크롬이나 엣지로 열어 인쇄해 주세요.';},900);}
function initPrint(){
  const st=document.createElement('style');st.id='prPage';document.head.appendChild(st);
  $('prKind').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>prKind(b.dataset.v)));
  const O=()=>prO(),bind=(id,f)=>$(id).addEventListener('change',()=>{f($(id));prSoon();});
  bind('prStart',()=>{});bind('prDays',()=>{});bind('prDpp',e=>O().dpp=+e.value);bind('prPaper',e=>O().paper=e.value);bind('prRh',e=>O().rh=e.value);bind('prSkip',e=>O().skip=e.checked?1:0);
  bind('prStn',()=>{});bind('prDay',()=>{});bind('prSDays',()=>{});bind('prFmt',e=>O().sFmt=e.value);bind('prSPaper',e=>O().sPaper=e.value);bind('prBk',e=>O().sBk=e.checked?1:0);bind('prGrp',e=>O().sGrp=e.checked?1:0);bind('prCt',e=>O().sCt=e.checked?1:0);
  bind('prRev',e=>O().dRev=e.checked?1:0);bind('prAll',e=>O().dAll=e.checked?1:0);
  $('prGo').addEventListener('click',doPrint);$('prClose').addEventListener('click',closePrn);
  $('prDsGo').addEventListener('click',()=>{closePrn();go('dash');});
  $('prBtn').addEventListener('click',()=>openPrn('chart'));
  $('stPr').addEventListener('click',()=>openPrn('stn',{stn:$('stSel').value,day:$('stDay').value}));
  $('dsPr').addEventListener('click',()=>openPrn('dash'));
  window.addEventListener('resize',()=>{if(!$('prn').hidden)prFit();});
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&!e.altKey&&String(e.key).toLowerCase()==='p'){e.preventDefault();if($('prn').hidden)openPrn(!$('dash').hidden?'dash':curTab==='stn'?'stn':'chart',curTab==='stn'?{stn:$('stSel').value,day:$('stDay').value}:null);else doPrint();return;}
    if(e.key==='Escape'&&!$('prn').hidden&&$('cfm').hidden)closePrn();});
}
