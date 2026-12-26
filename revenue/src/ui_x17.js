/* SkyDesk Revenue v0.17.0 — 시각화 4 · 5: 선수금 증감 폭포(선수금과 수익) · 매출채권 연령 막대(매출채권 연령 분석)
   계산은 기존 값(U.flowOf · RV.arOf)을 그대로 읽어 그리기만 한다. 표와 같은 값이 나온다. */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{ENT}=RV;
const {esc,N,W,WK,ymK,A}=U;
const en=()=>U.lang&&U.lang()==='en';
const tk=v=>{const a=Math.abs(v),s=v<0?'−':'';if(en())return s+(a>=1e9?'₩'+(a/1e9).toFixed(a>=1e11?0:1).replace(/\.0$/,'')+'B':a>=1e6?'₩'+Math.round(a/1e6)+'M':'₩'+Math.round(a).toLocaleString('en-US'));
  return s+(a>=1e8?(a/1e8).toFixed(a>=1e10?0:1).replace(/\.0$/,'')+'억':a>=1e4?Math.round(a/1e4).toLocaleString('ko-KR')+'만':String(Math.round(a)));};
const nice=v=>{if(v<=0)return 1;const p=Math.pow(10,Math.floor(Math.log10(v))),m=v/p;for(const s of [1,1.2,1.5,2,2.5,3,4,5,6,8,10])if(m<=s)return s*p;return 10*p;};

/* ── 4. 선수금 증감 폭포: 월초 잔액 → + 판매 · 변경 → − 탑승 → − 타사 운송 → − 환불 → − 만료 → 월말(현재) 잔액 ── */
function fallSteps(m){const f=U.flowOf(m),cur=m===A.D.M0;
  return {f,cur,st:[['월초 잔액',f.open,'tot'],['판매 · 변경 수납분',f.sold,'d'],['탑승(수익)',-f.fl,'d'],['타사 운송분',-f.oal,'d'],['환불',-f.rf,'d'],['만료',-f.ex,'d'],[cur?'현재 잔액':'월말 잔액',f.close,'tot']]};}
function flowFall(m){const {f,cur,st}=fallSteps(m);let run=0;const bars=st.map(([nm,v,k])=>{let lo,hi;if(k==='tot'){lo=0;hi=v;run=v;}else{lo=Math.min(run,run+v);hi=Math.max(run,run+v);run+=v;}return {nm,v,k,lo,hi,end:run};});
  const max=nice(Math.max(...bars.map(b=>b.hi))),pc=x=>(x/max*100).toFixed(2)+'%';
  const col=(b,i)=>{const c=b.k==='tot'?'tot':b.v>=0?'up':'dn',sg=b.k==='tot'?'':b.v>=0?'+ ':'− ',lab=b.k==='tot'?tk(b.v):sg+tk(Math.abs(b.v));
    return `<span class="wfc"><i class="wfb ${c}" style="bottom:${pc(b.lo)};height:max(2px,${pc(b.hi-b.lo)})" data-tip="${esc(ymK(m)+' '+b.nm+' '+(b.k==='tot'?'':sg)+W(Math.abs(b.v)))}"></i><b style="bottom:calc(${pc(b.hi)} + 3px)">${lab}</b>${i<bars.length-1?`<em class="wfl" style="bottom:${pc(b.end)}"></em>`:''}</span>`;};
  const chg=f.close-f.open;
  return `<div class="wf"><div class="wfh"><h3>${ymK(m)} 선수금 증감</h3><span class="sm ${chg>=0?'':'red'}">${cur?'현재까지':'한 달'} ${chg>=0?'+':'−'}${WK(Math.abs(chg))}</span></div>
    <div class="wfg" role="img" aria-label="${esc(ymK(m)+' 선수금 월초 잔액 '+W(f.open)+', '+(cur?'현재 잔액 ':'월말 잔액 ')+W(f.close))}"><div class="ccy"><span>${tk(max)}</span><span>${tk(max/2)}</span><span>0</span></div>
      <div class="wfp">${bars.map(col).join('')}</div><div class="wfx">${bars.map((b,i)=>`<span><i class="wfn">${i+1}</i><em class="wfnm">${b.nm}</em></span>`).join('')}</div></div>
    <ol class="wfli">${bars.map((b,i)=>`<li><i class="wfn">${i+1}</i><span>${b.nm}</span><b class="${b.k==='tot'?'':b.v>=0?'up':'dn'}">${b.k==='tot'?W(b.v):(b.v>=0?'+ ':'− ')+W(Math.abs(b.v))}</b></li>`).join('')}</ol>
    <p class="sm mut" style="margin:6px 0 0">위 표의 같은 달 줄과 같은 값입니다. 초록은 선수금이 증가한 금액, 주황은 감소한 금액(수익 인식 · 타사 운송 · 환불 · 만료)입니다. 만료는 추정 인식과 전월 추정분 환입을 더한 순액이라 음수(환입이 더 큼)이면 증가한 쪽으로 그려집니다.</p></div>`;}

/* ── 5. 매출채권 연령: 정산처별 누적 막대(미도래 · 7일 이내 · 8 ~ 30일 · 31일 이상) — 아래 표와 같은 기준(RV.arOf, 입금 예정일 기준) ── */
/* 구간은 회차 상태가 아니라 기준일 − 입금 예정일로 정한다(R35-01) — 예정일 전에 부족 · 초과 입금된 회차도 미도래.
   오늘이 예정일인 회차도 미도래(대시보드 「경과」 = 예정일이 기준일보다 앞선 것만, R33-01과 같은 기준). 표(ui_b.js)도 이 함수를 쓴다 */
const ageK=(b,T0)=>{const d=T0-b.due;return d<=0?0:d<=7?1:d<=30?2:3;};
U.ageK=ageK;
const BK=[['입금 예정일 미도래','#a9c0de'],['경과 7일 이내','#e8c35a'],['경과 8 ~ 30일','#e0873a'],['경과 31일 이상','#c4402f']];
function agePlan(){const {D,L}=A,T0=D.T,rows=new Map(),tot=[0,0,0,0];
  for(const b of L.batches){const v=RV.arOf(b);if(!v)continue;const k=ageK(b,T0);
    if(!rows.has(b.e))rows.set(b.e,{e:b.e,by:[0,0,0,0],n:[0,0,0,0]});const r=rows.get(b.e);r.by[k]+=v;r.n[k]++;tot[k]+=v;}
  const list=[...rows.values()].map(r=>({...r,sum:r.by.reduce((s,x)=>s+x,0),od:r.by[1]+r.by[2]+r.by[3]})).filter(r=>Math.abs(r.sum)>=1||r.by.some(x=>Math.abs(x)>=1))
    .sort((a,b)=>b.od-a.od||b.sum-a.sum);
  return {list,tot,sum:tot.reduce((s,x)=>s+x,0),od:tot[1]+tot[2]+tot[3]};}
function ageChart(){const P0=agePlan(),{list,tot}=P0,max=Math.max(1,...list.map(r=>r.by.reduce((s,x)=>s+Math.max(0,x),0)));
  const row=r=>{const nm=ENT[r.e].nm,neg=r.by.some(x=>x<=-1);
    return `<div class="agr"><span class="agn" title="${esc(nm)}">${esc(nm)}</span><span class="agb">${r.by.map((v,k)=>v>0?`<i style="width:${(v/max*100).toFixed(2)}%;background:${BK[k][1]}" data-tip="${esc(nm+' — '+BK[k][0]+' '+W(v)+' · '+N(r.n[k])+'개 회차')}"></i>`:'').join('')}</span>
      <span class="agv">${W(r.sum)}${r.od>=1?` <span class="pill ${r.by[3]>=1?'red':'amb'}">경과 ${WK(r.od)}</span>`:''}${neg?' <span class="sm mut" data-tip="초과 입금(음수 매출채권)이 있는 구간은 막대에서 제외하고 합계에는 포함했습니다">초과 입금 차감</span>':''}</span></div>`;};
  const pct=P0.sum>0?(P0.od/P0.sum*100):0;
  return `<div class="agk"><div><span>매출채권 합계</span><b>${WK(P0.sum)}</b></div><div class="${P0.od>=1?'bad':''}"><span>입금 예정일 경과</span><b>${WK(P0.od)}</b><small>합계의 ${pct.toFixed(pct<1&&pct>0?2:1)}%</small></div><div class="${tot[3]>=1?'bad':''}"><span>31일 이상</span><b>${tot[3]>=1?WK(tot[3]):'없음'}</b></div></div>
    <div class="agg">${list.map(row).join('')}</div>
    <p class="lgd agl">${BK.map((b,k)=>`<span><i style="background:${b[1]}"></i>${b[0]} <b>${WK(tot[k])}</b></span>`).join('')}</p>
    <p class="sm mut" style="margin:4px 0 10px">정산처별로 입금 예정일이 지난 금액이 큰 순서입니다. 막대 길이는 가장 큰 정산처 기준이며, 아래 표의 합계와 같습니다(화물 매출채권은 <a href="#/st-cgo">화물 정산</a>). 구간은 기준일과 입금 예정일의 차이로 나누며, 오늘이 예정일인 회차와 예정일 전에 부족 · 초과 입금된 회차는 미도래입니다.</p>`;}

U.X17={fallSteps,flowFall,agePlan,ageChart};
})();
