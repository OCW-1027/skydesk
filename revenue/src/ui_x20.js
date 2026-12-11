/* SkyDesk Revenue v0.20.0 — 시각화 6: ADM 회수 흐름(심사 › ADM 관리)
   여행사 귀책 적발 → ADM 발행 → 청구 유지(철회 제외) → 수금 완료의 깔때기, 회수율, 적발 월별 회수 막대.
   계산은 기존 값(U.liveFs · U.fst — 심사 화면 목록과 같은 기준)을 그대로 읽어 그리기만 한다. 장부 ADM 미수금(L.adm.ar)과 같은 값 */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{esc,N,W,WK,ymK,A}=U;
const ISS=new Set(['issued','disputed','upheld','done','withdrawn']),OPEN=new Set(['issued','disputed','upheld']);
/* 상태별 묶음 — ADM 대상(여행사 귀책)만 */
function admPlan(){const fs=U.liveFs().filter(f=>f.liable==='ADM'),M0=A.D.M0,ms=[M0-3,M0-2,M0-1,M0],z=()=>({n:0,a:0});
  const by={},tot={all:z(),iss:z(),keep:z(),done:z(),open:z(),wd:z(),wait:z(),skip:z(),disp:z()},mon=new Map(ms.map(m=>[m,{done:0,open:0,wd:0,wait:0,skip:0}]));
  const add=(k,v)=>{tot[k].n++;tot[k].a+=v;};
  for(const f of fs){const st=U.fst(f).st,v=f.amt+f.fee;by[st]=(by[st]||0)+v;add('all',v);
    if(ISS.has(st)){add('iss',v);if(st!=='withdrawn')add('keep',v);}
    if(st==='done')add('done',v);else if(OPEN.has(st))add('open',v);else if(st==='withdrawn')add('wd',v);else if(st==='skip')add('skip',v);else add('wait',v);
    if(st==='disputed')add('disp',v);
    const r=mon.get(RV.ymOf(f.day));if(r){const k=st==='done'?'done':OPEN.has(st)?'open':st==='withdrawn'?'wd':st==='skip'?'skip':'wait';r[k]+=v;}}
  return {tot,ms,mon,rate:tot.keep.a>0?tot.done.a/tot.keep.a:0};}
const K=[['done','수금 완료','#2f7d5b'],['open','미회수(발행 · 소명 · 확정)','#d9822b'],['wd','철회','#9aa5b1'],['wait','처리 대기 · 보류','#c9d3df'],['skip','면제','#e6ebf1']];
const pctS=(a,b)=>b>0?(a/b*100).toFixed(1)+'%':'—';
function admFlow(){const P=admPlan(),t=P.tot;
  const steps=[['적발(여행사 귀책)',t.all,null],['ADM 발행',t.iss,t.all],['청구 유지(철회 제외)',t.keep,t.iss],['수금 완료',t.done,t.keep]],max=Math.max(1,t.all.a);
  const fun=steps.map(([nm,x,prev])=>`<div class="agr"><span class="agn">${nm}</span><span class="agb"><i style="width:${(x.a/max*100).toFixed(2)}%;background:#4a6fa5" data-tip="${esc(nm+' '+N(x.n)+'건 · '+W(x.a))}"></i></span><span class="agv">${N(x.n)}건 · ${WK(x.a)}${prev?` <span class="sm mut">앞 단계의 ${pctS(x.a,prev.a)}</span>`:''}</span></div>`).join('');
  const mmax=Math.max(1,...P.ms.map(m=>{const r=P.mon.get(m);return K.reduce((s,k)=>s+r[k[0]],0);}));
  const mon=P.ms.map(m=>{const r=P.mon.get(m),keep=r.done+r.open;return `<div class="agr"><span class="agn">${ymK(m)} 적발</span><span class="agb">${K.map(k=>r[k[0]]>0?`<i style="width:${(r[k[0]]/mmax*100).toFixed(2)}%;background:${k[2]}" data-tip="${esc(ymK(m)+' 적발 — '+k[1]+' '+W(r[k[0]]))}"></i>`:'').join('')}</span><span class="agv">회수율 ${pctS(r.done,keep)}</span></div>`;}).join('');
  const ar=A.L&&A.L.adm?A.L.adm.ar:t.open.a;
  return `<section id="admFlow"><h2>ADM 회수 흐름</h2>
    <div class="agk"><div><span>회수율(금액)</span><b>${pctS(t.done.a,t.keep.a)}</b><small>수금 완료 ÷ 청구 유지</small></div><div class="${t.open.a>=1?'':'ok'}"><span>미회수 ADM</span><b>${WK(t.open.a)}</b><small>${N(t.open.n)}건 · 장부 ADM 미수금 ${WK(ar)}</small></div><div><span>소명 접수 중</span><b>${N(t.disp.n)}건</b><small>${WK(t.disp.a)}</small></div></div>
    <div class="agg">${fun}</div>
    <h3 class="sm" style="margin:12px 0 4px">적발 월별 처리 결과</h3>
    <div class="agg">${mon}</div>
    <p class="lgd agl">${K.map(k=>`<span><i style="background:${k[2]}"></i>${k[1]} <b>${WK(t[k[0]].a)}</b></span>`).join('')}</p>
    <p class="sm mut" style="margin:4px 0 10px">여행사 귀책(ADM 대상) 적발 건만 셉니다(직판 건의 내부 시정은 제외). 금액은 과소 징수액 + ADM 수수료이며, 위 단계 표시 · 아래 목록과 같은 기준입니다. 회수율은 철회를 뺀 청구 금액 중 수금이 끝난 비율이고, 미회수 ADM은 장부의 ADM 미수금과 같습니다. 월별 막대는 적발일이 속한 달 기준이며 최근 네 달만 보입니다.</p></section>`;}
U.X20={admPlan,admFlow};
})();
