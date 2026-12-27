/* SkyDesk Revenue v0.21.0 — 시각화 7 · 8 · 9: 인터라인 상대사별 순액(정산 › 타사 정산) · 부채 잔액 추이(회계 · 마감 › 전표 요약) · 예산 대비 실적(보고서 › 부서별 집계 › 예산 대비)
   계산은 기존 값(L.ich · L.ma · RV.ccBudRep)을 그대로 읽어 그리기만 한다. 각 화면의 표 · 장부 잔액과 같은 값 */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{PRT,ACC,AI,AG,ymFirst}=RV,{esc,N,W,WK,md,ymK,A,P}=U;
P.ich={m:'un'};
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0),pct=v=>(v*100).toFixed(1)+'%',sg=v=>(v>=0?'+':'−')+WK(Math.abs(v));

/* ── 7. 인터라인 상대사별 순액: 가운데 선에서 왼쪽 = 지급(피청구액), 오른쪽 = 수취(청구액) ── */
function ichPlan(k){const {D,L}=A,un=k==='un',X=L.ich.filter(x=>un?!x.paid:x.m===+k),by=new Map();
  for(const x of X){const r=by.get(x.p)||{p:x.p,out:0,in:0,net:0,ms:[]};r.out+=x.out;r.in+=x.in;r.net+=x.net;r.ms.push(x);by.set(x.p,r);}
  const list=[...by.values()].sort((a,b)=>b.net-a.net||a.p-b.p),nx=L.ich.filter(x=>!x.paid).reduce((d,x)=>d==null||x.day<d?x.day:d,null);
  return {k,list,out:sum(X,x=>x.out),in:sum(X,x=>x.in),net:sum(X,x=>x.net),nx,nxNet:nx==null?0:sum(L.ich.filter(x=>!x.paid&&x.day===nx),x=>x.net)};}
const netT=v=>Math.abs(v)<1?'순액 없음':(v>0?'순수취 ':'순지급 ')+WK(Math.abs(v));
function ichChart(){const {D,L}=A,ms=[];for(let m=D.M0-3;m<=D.M0;m++)ms.push(m);if(P.ich.m!=='un'&&!ms.includes(+P.ich.m))P.ich.m='un';
  const un=P.ich.m==='un',Q=ichPlan(P.ich.m),max=Math.max(1,...Q.list.map(r=>Math.max(r.out,r.in))),w=v=>`calc((100% - var(--bfv)) * ${(v/max).toFixed(4)})`;
  const row=r=>{const nm=PRT[r.p].nm;return `<div class="bfr"><span class="agn"><b>${esc(nm)}</b> <span class="sm mut">${PRT[r.p].kind}</span></span>
    <span class="bfl"><em>${WK(r.in)}</em><i style="width:${w(r.in)}" data-tip="${esc(nm+' — 피청구액(지급) '+W(r.in))}"></i></span><span class="bfg"><i style="width:${w(r.out)}" data-tip="${esc(nm+' — 청구액(수취) '+W(r.out))}"></i><em>${WK(r.out)}</em></span>
    <span class="agv"><b>${netT(r.net)}</b></span></div>`;};
  return `<div id="ichChart"><div class="bar">${U.segSel('ich.m',[['un','미정산 전체']].concat(ms.map(m=>[m,ymK(m)+' 탑승분'])),P.ich.m)}</div>
    <div class="agk"><div><span>수취 예정액</span><b>${WK(Q.out)}</b><small>자사가 청구한 금액</small></div><div><span>지급 예정액</span><b>${WK(Q.in)}</b><small>자사가 청구받은 금액</small></div>
      <div><span>순액</span><b>${netT(Q.net)}</b><small>${un?(Q.nx!=null?`<span>다음 정산일 ${md(Q.nx)}</span> · <span>${netT(Q.nxNet)}</span>`:'정산 대기 없음'):(L.ich.some(x=>x.m===+P.ich.m&&!x.paid)?'정산 예정':'정산 완료')}</small></div></div>
    ${Q.list.length?`<div class="bf" role="img" aria-label="${esc('제휴 항공사별 청구액과 피청구액')}"><div class="bfr bfh"><span></span><span class="bfl"><em>지급(피청구액)</em></span><span class="bfg"><em>수취(청구액)</em></span><span></span></div>${Q.list.map(row).join('')}</div>`:'<p class="empty">해당 월의 타사 정산 내역이 없습니다.</p>'}
    <p class="sm mut" style="margin:8px 0 14px">가운데 선의 오른쪽은 자사가 받을 금액, 왼쪽은 자사가 지급할 금액이며 막대 길이는 같은 기준입니다. 순액이 큰 항공사부터 표시합니다. ${un?'미정산 전체의 두 금액은 장부의 타사 정산 미수금 · 미지급금 잔액과 같습니다.':'아래 표의 같은 달 행과 같은 값입니다.'}</p></div>`;}

/* ── 8. 부채 잔액 추이: 부채 계정의 월말 잔액(최근 네 달, 마지막은 현재). 계정마다 크기가 크게 달라 칸마다 따로 맞춘다 ── */
function liabPlan(){const {D,L}=A,ks=ACC.map((a,i)=>[a,i]).filter(x=>x[0][2]==='부채'),ms=[];for(let m=D.M0-3;m<=D.M0;m++)ms.push(m);
  const at=(i,m)=>{let v=0;for(const [mm,r] of L.ma)if(mm<=m)v-=r[i];return Math.abs(v)<.5?0:v;};
  const rows=ks.map(([a,i])=>({code:a[0],nm:a[1],v:ms.map(m=>at(i,m)),bal:-L.bal[i]})),tot=ms.map((m,j)=>sum(rows,r=>r.v[j]));
  return {ms,rows,tot,on:rows.filter(r=>r.v.some(v=>v)),off:rows.filter(r=>!r.v.some(v=>v))};}
function liabChart(){const Q=liabPlan(),{ms,tot}=Q,M0=A.D.M0,z=ms.length-1,un=Q.rows.find(r=>r.code==='2100').v[z],ref=ms[z-1],d=tot[z]-tot[z-1],top=[...Q.rows].map(r=>({nm:r.nm,d:r.v[z]-r.v[z-1]})).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d))[0];
  const card=(nm,v)=>`<div class="lbm"><h4>${nm}</h4><p><b>${WK(v[z])}</b> <span class="sm mut">${sg(v[z]-v[z-1])}</span></p>${U.cols(ms.map((m,j)=>({v:Math.max(0,v[j]),x:m===M0?'현재':ymK(m),dim:m===M0,lab:'',tip:`${nm} — ${m===M0?'현재':ymK(m)+' 말'} ${W(v[j])}`})),{h:72,cls:'mini4'}).replace(/<div class="ccy">.*?<\/div>/,'')}</div>`;
  return `<section id="liabChart"><h2>부채 잔액 추이 <span class="sm mut">월말 잔액 · 최근 네 달</span></h2>
    <div class="agk"><div><span>부채 합계</span><b>${WK(tot[z])}</b><small>현재 장부 잔액</small></div><div><span>${ymK(ref)} 말 대비</span><b>${sg(d)}</b><small>${Math.abs(top.d)>=1?`<span>가장 큰 변동</span> · <span>${top.nm}</span>`:'변동 없음'}</small></div><div><span>선수금 비중</span><b>${tot[z]>0?pct(un/tot[z]):'—'}</b><small>탑승 전 항공권 대금</small></div></div>
    <div class="lbg">${card('부채 합계',tot)}${Q.on.map(r=>card(r.nm,r.v)).join('')}</div>
    <p class="sm mut" style="margin:10px 0 0">막대는 각 월말의 장부 잔액이며 연한 막대는 진행 중인 달의 현재 잔액입니다. 금액 옆의 증감은 전월 말과 비교한 값입니다. 계정마다 금액 차이가 커서 막대 높이는 칸마다 따로 조정했으므로, 계정끼리의 크기는 금액으로 비교합니다.${Q.off.length?` <span>잔액이 없는 계정: ${Q.off.map(r=>r.nm).join(' · ')}</span>`:''}</p></section>`;}

/* ── 9. 예산 대비 실적: 부서별 판매 목표 달성률(세로선 = 기간 진도율) · 할인 · 무상 한도 사용률(세로선 = 한도 100%) ── */
const LOW=B=>r=>r.sr!=null&&r.sr<B.prog*.9;      /* 표(ui_cc.js)와 같은 기준 */
function budPlan(B){const low=LOW(B),S0=B.rows.filter(r=>r.s>0).sort((a,b)=>b.s-a.s),s=S0.filter((r,i)=>i<10||low(r)),d=B.rows.filter(r=>r.d>0).sort((a,b)=>b.dr-a.dr);
  return {s,more:S0.length-s.length,d,low,sMax:Math.max(1,...s.map(r=>r.sr)),dMax:Math.max(1,...d.map(r=>r.dr))};}
function budChart(B){const Q=budPlan(B),cur=B.prog<1,ln=(v,max)=>`<u style="left:${Math.min(100,v/max*100).toFixed(2)}%"></u>`;
  const row=(r,v,max,mk,c,pill,tip,amt)=>`<div class="bur"><span class="agn">${esc(RV.ccNm(r.c))}</span><span class="but"><i class="${c}" style="width:${Math.max(v>0?.6:0,v/max*100).toFixed(2)}%" data-tip="${esc(tip)}"></i>${ln(mk,max)}</span><span class="agv"><b>${pct(v)}</b>${pill?` ${pill}`:''}<em>${amt}</em></span></div>`;
  const L1=Q.s.map(r=>{const lo=Q.low(r),nm=RV.ccNm(r.c);return row(r,r.sr,Q.sMax,B.prog,lo?'lo':'',lo?'<span class="pill red">목표 미달</span>':'',nm+' — 판매 실적 '+W(r.sale)+' ÷ 판매 목표 '+W(r.s),WK(r.sale)+' / '+WK(r.s));}).join('');
  const L2=Q.d.map(r=>{const nm=RV.ccNm(r.c),c=r.st===2?'ov':r.st===1?'wa':'';return row(r,r.dr,Q.dMax,1,c,r.st===2?'<span class="pill red">한도 초과</span>':r.st===1?'<span class="pill amb">주의</span>':'',nm+' — 사용액 '+W(r.disc)+' ÷ 한도 '+W(r.d),WK(r.disc)+' / '+WK(r.d));}).join('');
  if(!L1&&!L2)return '';
  return `<div id="budChart" class="g2"><div><h3>판매 목표 달성률</h3>${L1?`<div class="bug">${L1}</div>`:'<p class="empty">판매 목표가 있는 부서가 없습니다.</p>'}
      <p class="sm mut">${cur?`세로선은 기간 진도율 ${pct(B.prog)}입니다. 막대가 세로선에 도달하면 계획대로 진행 중인 것이며, 진도율의 90%에 미달하면 「목표 미달」입니다.`:'세로선은 목표 100%이며, 달성률이 90%에 미달하면 「목표 미달」입니다.'}${Q.more>0?` <span>목표가 큰 10개 부서와 목표 미달 부서를 표시하며, 나머지 ${N(Q.more)}개 부서는 아래 표에 있습니다.</span>`:''}</p></div>
    <div><h3>할인 · 무상 한도 사용률</h3>${L2?`<div class="bug">${L2}</div>`:'<p class="empty">할인 · 무상 한도가 있는 부서가 없습니다.</p>'}
      <p class="sm mut">세로선은 한도 100%입니다. 사용률이 높은 부서부터 표시하며, 80% 이상은 「주의」, 100% 이상은 「한도 초과」입니다.</p></div></div>`;}
U.X24={ichPlan,ichChart,liabPlan,liabChart,budPlan,budChart};
})();
