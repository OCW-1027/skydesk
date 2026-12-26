/* SkyDesk Revenue v0.16.0 — 대시보드 시각화: 앞으로 14일 입금 예정 · 판매 보고(DSR) 제출 현황 · 월 마감 진행
   계산은 기존 장부(L.batches · 화물 회차 · L.dsr · closeCheck)를 그대로 읽어 모으기만 한다. 금액 · 건수는 업무 일정(cal) · 판매 보고 현황(dsr-stat) · 월 마감(close) 화면과 같다. */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{AG,ENT,dstr,dowOf,ymFirst,ymLast}=RV;
const {esc,N,W,WK,md,mdw,ymK,ymL,A}=U;

/* 정산처 묶음: 업무 일정과 같은 묶음(ENT.grp) + 화물. 상품권은 입금이 없어 제외 */
const GRP=[['BSP','BSP · ARC','#23497c'],['카드','카드 · 간편결제','#58a6ea'],['판매사','제휴 판매사 · 총판','#c9a227'],['현금','지점 수납(현금)','#8f4a9e'],['타사','타사 정산(ICH)','#1f6fb5'],['화물','화물(CASS · 총판)','#d9772b']];
const GI={};GRP.forEach((g,j)=>GI[g[0]]=j);

/* 오늘 ~ 앞으로 14일(업무 일정 화면과 같은 기간) 입금 예정 + 입금 예정일이 지난 미입금 */
function cashPlan(){const {D,L}=A,T0=D.T,T1=T0+14,days=[],late={amt:0,n:0,by:GRP.map(()=>0)};
  for(let d=T0;d<=T1;d++)days.push({d,by:GRP.map(()=>0),es:GRP.map(()=>new Set()),tot:0});
  const add=(due,g,amt,e)=>{const x=days[due-T0];x.by[g]+=amt;x.tot+=amt;x.es[g].add(e);};
  for(const b of L.batches){const g=GI[ENT[b.e].grp];if(g==null||!(b.amt>0))continue;
    if((b.st==='wait'||b.st==='late')&&b.due>=T0&&b.due<=T1)add(b.due,g,b.amt,b.e);      // 오늘이 입금 예정일인 미입금 회차는 오늘 칸(R33-01)
    else if(b.st==='late'&&b.due<T0){late.amt+=b.amt;late.n++;late.by[g]+=b.amt;}}
  const X=L.x15;if(X)for(const b of X.cg.bat){if(!(b.amt>0))continue;const e='cg'+(b.ch==='CASS'?'C':b.ag);
    if((b.st==='wait'||b.st==='late')&&b.due>=T0&&b.due<=T1)add(b.due,GI['화물'],b.amt,e);else if(b.st==='late'&&b.due<T0){late.amt+=b.amt;late.n++;late.by[GI['화물']]+=b.amt;}}
  const tot=days.reduce((s,x)=>s+x.tot,0),gt=GRP.map((g,j)=>days.reduce((s,x)=>s+x.by[j],0)),top=days.reduce((a,x)=>x.tot>a.tot?x:a,days[0]);
  return {T0,T1,days,late,tot,gt,top};}

const nice=v=>{if(v<=0)return 1;const p=Math.pow(10,Math.floor(Math.log10(v))),m=v/p;for(const s of [1,1.5,2,3,4,5,6,8,10])if(m<=s)return s*p;return 10*p;};
const tk=v=>U.lang&&U.lang()==='en'?(v>=1e9?'₩'+(v/1e9).toFixed(v>=1e10?0:1).replace(/\.0$/,'')+'B':v>=1e6?'₩'+Math.round(v/1e6)+'M':'₩'+Math.round(v).toLocaleString('en-US')):v>=1e8?(v/1e8).toFixed(v%1e8?1:0)+'억':v>=1e4?Math.round(v/1e4).toLocaleString('ko-KR')+'만':String(Math.round(v));
const off=d=>!RV.holBiz('KR',d);
const DWE=['Su','Mo','Tu','We','Th','Fr','Sa'],dw=d=>U.lang&&U.lang()==='en'?DWE[dowOf(d)]:U.DW[dowOf(d)];      // 축의 요일(영문 화면은 두 글자 영문)
const hn=nm=>U.lang&&U.lang()==='en'&&RV.HOLE&&RV.HOLE[nm]?RV.HOLE[nm]:nm;      // 본사(한국) 은행 휴무일 — 주말 · 한국 공휴일

function cashCard(){const P0=cashPlan(),{days,late,T0}=P0,max=nice(Math.max(1,late.amt,...days.map(x=>x.tot)));
  const seg=(v,j,tip)=>v>0?`<i style="height:${(v/max*100).toFixed(2)}%;background:${GRP[j][2]}" data-tip="${esc(tip)}"></i>`:'';
  const col=x=>{const lab=x.tot>0?`<b>${tk(x.tot)}</b>`:'',hol=off(x.d),nm=hol?RV.holName('KR',x.d):'';
    return `<span class="cpc${hol?' off':''}${x.d===T0?' now':''}"${hol?` data-tip="${esc(mdw(x.d)+' — '+(nm?hn(nm):'주말')+' · 본사 은행 휴무')}"`:''}>${lab}${GRP.map((g,j)=>seg(x.by[j],j,`${mdw(x.d)} ${g[1]} ${W(x.by[j])}${x.es[j].size>1?' · '+x.es[j].size+'개 정산처':''}`)).reverse().join('')}</span>`;};
  const lc=late.amt>0?`<span class="cpc late">${`<b>${tk(late.amt)}</b>`}${GRP.map((g,j)=>seg(late.by[j],j,`입금 예정일 경과 ${g[1]} ${W(late.by[j])}`)).reverse().join('')}</span>`:'';
  const xl=x=>{const dd=+dstr(x.d).slice(8);return `<span class="${off(x.d)?'off':''}">${x.d===T0?'<b>오늘</b>':`<em>${dd===1?(+dstr(x.d).slice(5,7))+'/1':dd}</em><small>${dw(x.d)}</small>`}</span>`;};
  const used=GRP.map((g,j)=>j).filter(j=>P0.gt[j]>0||late.by[j]>0);
  return `<section class="card cpcard"><header><h2>앞으로 14일 입금 예정</h2><a class="sm" href="#/cal">업무 일정</a></header>
    <div class="cpk"><div><span>입금 예정 합계</span><b>${WK(P0.tot)}</b></div><div><span>가장 많은 날</span><b>${P0.top.tot>0?mdw(P0.top.d):'—'}</b><small>${P0.top.tot>0?WK(P0.top.tot):''}</small></div><div class="${late.amt>0?'bad':''}"><span>입금 예정일 경과</span><b>${late.amt>0?WK(late.amt):'없음'}</b><small>${late.n?N(late.n)+'개 회차':''}</small></div></div>
    <div class="cfc${late.amt>0?' hl':''}" style="--h:170px" role="img" aria-label="${esc('앞으로 14일 입금 예정 합계 '+W(P0.tot))}"><div class="ccy"><span>${tk(max)}</span><span>${tk(max/2)}</span><span>0</span></div>
      <div class="cpp">${lc}${days.map(col).join('')}</div><div class="cpx">${late.amt>0?'<span class="late"><b>경과</b></span>':''}${days.map(xl).join('')}</div></div>
    <p class="lgd cpl">${used.map(j=>`<span><i style="background:${GRP[j][2]}"></i>${GRP[j][1]} <b>${WK(P0.gt[j]+late.by[j])}</b></span>`).join('')}</p>
    <p class="sm mut" style="margin:6px 0 0">정산 회차의 입금 예정일 기준입니다(화물 포함, 상품권 결제분은 입금이 없어 제외). 회색 칸은 본사(한국) 은행 휴무일이며 정산 회차는 휴무일이면 다음 영업일로 미룹니다(지점 수납은 지점이 있는 나라의 영업일 기준). 「경과」는 입금 예정일이 오늘보다 앞서는데 입금되지 않은 회차입니다(오늘이 예정일인 회차는 오늘 칸). 막대에 커서를 올리면 정산처별 금액이 표시됩니다. <a href="#/st-ent">정산처별 현황</a> · <a href="#/st-age">미수 연령</a></p></section>`;}

/* 판매 보고(DSR) 제출 현황: 판매 부서 × 최근 7일. 색 = 상태(판매 보고 현황 화면과 같은 기준) */
const SC={ok:['승인','ok'],rcv:['검증 대기','rcv'],sub:['결재 대기','sub'],ret:['반려','ret'],late:['미제출','late'],none:['미작성','wr'],draft:['작성 중','wr'],nil:['실적 없음','nil']};
const sk=o=>o.st==='nil'?'nil':o.over>0&&(o.st==='none'||o.st==='draft')?'late':o.st;
function dsrCard(){const {D,L}=A,T0=D.T,me=U.me(),units=me.unit!=null?[me.unit]:RV.AGS.BRL,n=7,from=T0-n,c={};
  const rows=units.map(ag=>{let cells='';for(let d=from;d<T0;d++){const o=L.dsr(ag,d),k=sk(o);c[k]=(c[k]||0)+1;
    cells+=k==='nil'?`<span class="hm nil" data-tip="${esc(AG[ag].nm+' '+mdw(d)+' — 실적 없음')}"></span>`:`<a class="hm ${SC[k][1]}" href="#/dsr/${ag}-${d}" data-tip="${esc(AG[ag].nm+' '+mdw(d)+' — '+SC[k][0])}" aria-label="${esc(AG[ag].nm+' '+mdw(d)+' '+SC[k][0])}"></a>`;}
    return `<div class="hmr"><span class="hml">${esc(AG[ag].nm)}</span>${cells}</div>`;}).join('');
  const hd=[];for(let d=from;d<T0;d++)hd.push(`<span${off(d)?' class="off"':''}>${+dstr(d).slice(8)}<small>${dw(d)}</small></span>`);
  const pend=(c.rcv||0)+(c.sub||0)+(c.ret||0);
  const lateAll=RV.dsrList(D,L,T0-21,T0-1,units).filter(o=>o.open&&sk(o)==='late').length,lateOut=lateAll-(c.late||0);      // 업무함은 최근 21일 기준
  return `<section class="card hmcard"><header><h2>판매 보고(DSR) 제출 현황</h2><a class="sm" href="#/dsr-stat">판매 보고 현황</a></header>
    <div class="hmk"><span class="${c.late?'bad':''}">미제출 <b>${N(c.late||0)}</b></span><span>처리 중 <b>${N(pend)}</b></span><span>승인 <b>${N(c.ok||0)}</b></span></div>
    <div class="hmg"><div class="hmr hmh"><span class="hml">최근 7일</span>${hd.join('')}</div>${rows}</div>
    ${lateOut>0?`<p class="sm" style="margin:8px 0 0"><span class="pill red">7일 이전 미제출 ${N(lateOut)}건</span> 업무함 · 판매 보고 현황은 최근 21일을 표시합니다.</p>`:''}
    <p class="lgd hml2">${['late','wr','sub','rcv','ret','ok'].map(k=>`<span><i class="hm ${k}"></i>${{late:'미제출',wr:'작성 전 · 중',sub:'결재 대기',rcv:'검증 대기',ret:'반려',ok:'승인'}[k]}</span>`).join('')}</p></section>`;}

/* 월 마감 진행: 점검 항목을 업무 순서대로 단계 표시 + 마감 예정일까지 남은 날 */
function closeBody(){const {D,S,L}=A,T0=D.T,pm=D.M0-1;
  if(RV.isClosed(D,S,pm))return `<p class="done" style="margin:0">${ymL(pm)} 마감 완료</p>`;
  const cc=RV.closeCheck(D,S,L,pm),okN=cc.filter(x=>x.ok&&!x.warn).length,due=ymLast(pm)+11,f0=ymFirst(D.M0),left=due-T0,el=Math.min(1,Math.max(0,(T0-f0)/(due-f0)));
  const ic=x=>x.ok?(x.warn?['amb','!']:['ok','✓']):['red','✕'];
  return `<div class="ctl"><div class="ctd"><b class="${left<0?'red':left<=3?'amb':''}">${left>0?'D-'+left:left===0?'D-day':'D+'+(-left)}</b><span>마감 예정일 ${mdw(due)}</span></div>
      <div class="ctb" data-tip="${esc(md(f0)+' ~ '+md(due)+' 중 '+Math.round(el*100)+'% 경과')}"><i style="width:${(el*100).toFixed(1)}%"></i></div>
      <p class="sm" style="margin:0" data-tr>점검 ${cc.length}개 항목 중 <b>${okN}개</b> 충족</p></div>
    <ol class="cst">${cc.map(x=>{const [k,s]=ic(x),to={in:'in-err',dsr:'dsr-chk',st:'st-rec',au:'au-new'}[x.go]||'close?cl='+pm;      /* 월 마감은 카드의 전월로(R33-03) */return `<li class="${k}"><span class="csi" aria-hidden="true">${s}</span><div><a href="#/${to}">${x.nm}</a><small>${esc(x.txt)}</small></div></li>`;}).join('')}</ol>`;}

U.X16={cashPlan,cashCard,dsrCard,closeBody};
})();
