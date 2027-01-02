/* ── D8 4단계: 영업 실적 분석의 「수익성」(⑥ 노선 · 지점 수익성, 비용 가정 입력)과 「계획 입력」(⑦ 계획 CSV 업로드 · 다운로드) ──
   비용 · 계획은 이 회사의 자료(DB.sisCost · DB.sisPlan)에 저장. 모두 가상 실적 위에서 계산하는 시연용 도구 */
const SPF_CASK0={'단거리':78,'중거리':70,'장거리':63};   // 좌석 km당 운항비(원) — 가상 기본값
const SPF_PAX0=14000;   // 승객당 변동비(공항 · 지상조업 · 기내식 · 판매 수수료, 원) — 가상 기본값
function spfCost(){const c=DB.sisCost||{};return {cask:Object.assign({},SPF_CASK0,c.cask||{}),pax:isFinite(c.pax)?c.pax:SPF_PAX0,br:Object.assign({},c.br||{})};}
/* 지점: 한국 판매는 한국 쪽 공항의 지점(서울 · 부산 …), 해외 판매는 그 나라 지점 */
function spfBr(D,i){const s=D.S[D.C.s[i]],ci=D.C.c[i];if(ci>=13)return (s.ctyN||'해외')+' 지점';const kr=s.dom?s.o:s.out?s.o:s.d;return (SIS_BR[kr]||'서울')+' 지점';}
let SPF_BB=null;   // 지점별 최근 12개월 판매액(필터 없이) — 지점 비용 기본값(판매액의 4%) 계산용
function spfBrCost0(b){const D=SIS.d;if(!SPF_BB||SPF_BB.D!==D){const o={};for(let i=D.CI[Math.max(0,SIS_N-12)];i<D.CI[SIS_N];i++){const k=spfBr(D,i);o[k]=(o[k]||0)+D.C.fare[i]+D.C.yq[i];}SPF_BB={D,o};}
  return Math.max(10,Math.round((SPF_BB.o[b]||0)/12*.04/1e7)*10);}   // 월 고정비(백만원) 가상 기본값 = 최근 12개월 월평균 판매액의 4%
const spfW=v=>!isFinite(v)?'–':(v/1e6).toLocaleString(undefined,{maximumFractionDigits:Math.abs(v)>=1e9?0:1});
const spfFlt=F=>!!(F.ag||F.sale||F.grp||F.pos);   /* 3.167.0: 비용은 편 전체의 비용이라 매출도 전체 판매로 — 여행사 하나만 선택하면 매출은 일부인데 비용은 전부여서 틀린 적자가 나오던 것 */
function spfRoutes(F0){const F=Object.assign({},F0,{ag:'',sale:'',grp:'',pos:''}),D=SIS.d,C=spfCost(),A=sisAgg(F,(t,i)=>D.S[t==='c'?D.C.s[i]:D.F.s[i]].rk,F.from,F.to),H={};D.S.forEach(x=>{H[x.rk]=x.haul;});
  return Object.keys(A).map(rk=>{const x=A[rk],rev=x.fare+x.yq,ck=C.cask[H[rk]]||C.cask['단거리'],fix=x.ask*ck,vc=x.pax*C.pax,cost=fix+vc,pr=rev-cost,y=x.pax>0?rev/x.pax:0,be=y>C.pax?fix/(y-C.pax):Infinity;
    return {rk,haul:H[rk]||'',pax:x.pax,seat:x.seat,lf:x.seat>0?x.pax/x.seat*100:NaN,rev,cost,pr,mg:rev>0?pr/rev*100:NaN,rask:x.ask>0?rev/x.ask:NaN,cask:x.ask>0?cost/x.ask:NaN,belf:x.seat>0&&isFinite(be)?be/x.seat*100:NaN};}).filter(r=>r.seat>0||r.rev>0);}
function spfBranches(F){const D=SIS.d,C=spfCost(),o={},ok=D.S.map(x=>sisSegOk(x,F)),n=F.to-F.from+1;
  for(let i=D.CI[Math.max(0,F.from)];i<D.CI[Math.min(SIS_N,F.to+1)];i++){if(!ok[D.C.s[i]]||!sisChOk(D.C.c[i],F))continue;const b=spfBr(D,i),x=o[b]||(o[b]={pax:0,rev:0,dir:0});x.pax+=D.C.pax[i];x.rev+=D.C.fare[i]+D.C.yq[i];if(SIS_CH[D.C.c[i]][0]==='직판')x.dir+=D.C.fare[i]+D.C.yq[i];}
  return Object.keys(o).map(b=>{const x=o[b],mc=isFinite(C.br[b])?C.br[b]:spfBrCost0(b),fc=mc*1e6*n;return {b,pax:x.pax,rev:x.rev,dsh:x.rev>0?x.dir/x.rev*100:NaN,mc,fc,cr:x.rev>0?fc/x.rev*100:NaN,ct:x.rev-fc};}).sort((a,b)=>b.rev-a.rev);}
function sisPf(){const F=SIS.f,v=$('sisV'),C=spfCost(),R=spfRoutes(F).sort((a,b)=>SIS.pfS==='mg'?(b.mg||-1e9)-(a.mg||-1e9):SIS.pfS==='belf'?(a.belf||1e9)-(b.belf||1e9):b.pr-a.pr),B=spfBranches(F);
  const T=R.reduce((a,r)=>{a.rev+=r.rev;a.cost+=r.cost;a.pr+=r.pr;return a;},{rev:0,cost:0,pr:0}),loss=R.filter(r=>r.pr<0),best=R.slice().sort((a,b)=>b.pr-a.pr)[0],worst=R.slice().sort((a,b)=>a.pr-b.pr)[0];
  const sc=[sisPerTxt(F),F.reg,F.haul,F.rts.length?F.rts.join(', '):''].filter(Boolean).join(' · ');
  v.innerHTML=`<div class="scard"><h4>노선 수익성 <small>${esc(sc)} · 단위 백만원 · 비용은 아래 가정으로 계산한 추정</small></h4>
   <p class="srmsg">${R.length?`${esc(sisPerTxt(F))} 추정 영업이익 ${spfW(T.pr)}백만원(이익률 ${T.rev>0?(T.pr/T.rev*100).toFixed(1):'–'}%). 노선 ${R.length}개 중 적자 ${loss.length}개${best?` · 이익이 가장 큰 노선 ${esc(best.rk)}(${spfW(best.pr)})`:''}${worst&&worst.pr<0?` · 적자가 가장 큰 노선 ${esc(worst.rk)}(${spfW(worst.pr)})`:''}.`:'선택한 조건에 운항 실적이 없습니다.'}</p>
   ${spfFlt(F)?'<p class="msg">노선 수익성은 위에서 선택한 판매 · 여행사 조건을 제외하고 전체 판매로 계산합니다. 비용이 편 전체의 비용이기 때문입니다.</p>':''}
   <div class="sfr"><span class="lb">정렬</span>${[['pr','이익 큰 순'],['mg','이익률 순'],['belf','손익분기 탑승률 낮은 순']].map(([k,t])=>sisChip('spfs',k,t,(SIS.pfS||'pr')===k)).join('')}<button class="btn" data-spfa="csv">CSV 다운로드</button><button class="btn" data-spfa="prn">인쇄 · PDF</button></div>
   <div class="stw"><table class="stbl" id="spfRt"><thead><tr><th>노선</th><th>거리</th><th>탑승객</th><th>탑승률</th><th>손익분기 탑승률</th><th>매출</th><th>비용</th><th>영업이익</th><th>이익률</th><th>RASK(원)</th><th>CASK(원)</th></tr></thead><tbody>
   ${R.slice(0,200).map(r=>`<tr class="${r.pr<0?'ngr':''}"><td class="nm" data-l="노선">${esc(r.rk)}</td><td data-l="거리">${esc(r.haul)}</td><td data-l="탑승객">${Math.round(r.pax).toLocaleString()}</td><td data-l="탑승률">${isFinite(r.lf)?r.lf.toFixed(1)+'%':'–'}</td><td data-l="손익분기 탑승률">${isFinite(r.belf)?r.belf.toFixed(1)+'%':'–'}</td><td data-l="매출">${spfW(r.rev)}</td><td data-l="비용">${spfW(r.cost)}</td><td data-l="영업이익"><b>${spfW(r.pr)}</b></td><td data-l="이익률">${isFinite(r.mg)?r.mg.toFixed(1)+'%':'–'}</td><td data-l="RASK">${isFinite(r.rask)?r.rask.toFixed(1):'–'}</td><td data-l="CASK">${isFinite(r.cask)?r.cask.toFixed(1):'–'}</td></tr>`).join('')}</tbody>
   <tfoot><tr><td class="nm">합계</td><td></td><td></td><td></td><td></td><td>${spfW(T.rev)}</td><td>${spfW(T.cost)}</td><td><b>${spfW(T.pr)}</b></td><td>${T.rev>0?(T.pr/T.rev*100).toFixed(1)+'%':'–'}</td><td></td><td></td></tr></tfoot></table></div>
   <p class="msg">손익분기 탑승률 = 운항비 ÷ (평균 운임 − 승객당 변동비) ÷ 공급석. 탑승률이 이 값보다 낮으면 적자입니다.</p></div>
  <div class="scard"><h4>지점별 판매 · 비용 <small>판매한 지점 기준(한국 판매는 출발 · 도착 한국 공항의 지점, 해외 판매는 그 국가 지점) · 단위 백만원</small></h4>
   <div class="stw"><table class="stbl" id="spfBr"><thead><tr><th>지점</th><th>탑승객</th><th>판매액</th><th>직판 비중</th><th>지점 비용(${F.to-F.from+1}개월)</th><th>판매 대비 비용</th><th>판매 − 지점 비용</th></tr></thead><tbody>
   ${B.map(r=>`<tr><td class="nm" data-l="지점">${esc(r.b)}</td><td data-l="탑승객">${Math.round(r.pax).toLocaleString()}</td><td data-l="판매액">${spfW(r.rev)}</td><td data-l="직판 비중">${isFinite(r.dsh)?r.dsh.toFixed(1)+'%':'–'}</td><td data-l="지점 비용">${spfW(r.fc)}</td><td data-l="판매 대비 비용">${isFinite(r.cr)?r.cr.toFixed(1)+'%':'–'}</td><td data-l="판매 − 지점 비용"><b>${spfW(r.ct)}</b></td></tr>`).join('')}</tbody></table></div></div>
  <div class="scard"><h4>비용 가정 <small>${DB.sisCost&&DB.sisCost.t?`마지막 저장 ${esc(new Date(DB.sisCost.t).toLocaleString())}`:'가상 기본값'}</small></h4>
   <div class="sfr"><span class="lb">좌석 km당 운항비(원)</span>${SIS_HAUL.map(h=>`<label class="spfin">${esc(h)} <input type="number" min="1" max="500" step="0.1" data-spfc="${esc(h)}" value="${C.cask[h]}"></label>`).join('')}</div>
   <div class="sfr"><span class="lb">승객당 변동비(원)</span><label class="spfin">공항 · 지상조업 · 기내식 · 수수료 <input type="number" min="0" max="500000" step="100" id="spfPax" value="${C.pax}"></label></div>
   <div class="sfr"><span class="lb">지점 월 고정비(백만원 · 기본값은 최근 12개월 월평균 판매액의 4%)</span>${B.map(r=>`<label class="spfin">${esc(r.b)} <input type="number" min="0" max="100000" step="1" data-spfb="${esc(r.b)}" value="${r.mc}"></label>`).join('')}</div>
   <div class="sfr"><button class="btn bp" data-spfa="save">가정 저장</button><button class="btn" data-spfa="reset">기본값으로</button></div></div>`;}
function spfCsv(){const R=spfRoutes(SIS.f),f1=v=>isFinite(v)?v.toFixed(1):'';
  admCSV(`노선수익성_${sisYm(SIS.f.from)}_${sisYm(SIS.f.to)}.csv`,['노선','거리','탑승객','탑승률(%)','손익분기 탑승률(%)','매출(원)','비용(원)','영업이익(원)','이익률(%)','RASK','CASK'],R.map(r=>[r.rk,r.haul,Math.round(r.pax),f1(r.lf),f1(r.belf),Math.round(r.rev),Math.round(r.cost),Math.round(r.pr),f1(r.mg),isFinite(r.rask)?r.rask.toFixed(2):'',isFinite(r.cask)?r.cask.toFixed(2):'']));}
function spfPrint(){const o=$('sisV');if(!o)return;const w=window.open('','_blank');if(!w)return noticeMsg('새 창을 열 수 없습니다(팝업 차단을 풀어 주세요).',1);const c=o.cloneNode(true);c.querySelectorAll('.sfr,.btn').forEach(x=>x.remove());
  w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${tL('노선 · 지점 수익성','Route and station profitability')}</title><style>body{font-family:'IBM Plex Sans KR',sans-serif;margin:24px;color:#0f172a}h4{margin:14px 0 8px;font-size:16px}h4 small{display:block;font-size:11px;color:#64748b;font-weight:400}table{border-collapse:collapse;width:100%;font-size:11px}th,td{border:1px solid #cbd5e1;padding:3px 5px;text-align:right}th{background:#f1f5f9;text-align:center}td:first-child{text-align:left}tr.ngr td{color:#b91c1c}p{font-size:12px}p.f{font-size:10px;color:#64748b;margin-top:14px}</style></head><body>${c.innerHTML}<p class="f">Liberaura Works · ${tL('영업 실적 분석 · 시연용 가상 실적 · 비용은 가정값 추정','Sales analysis · fictional demo results · costs are estimates')} · ${new Date().toLocaleString()}</p></body></html>`);w.document.close();setTimeout(()=>{try{w.print();}catch(e){}},400);}
/* ── ⑦ 계획 입력: 노선 × 월 탑승객 · 여객매출(백만원) CSV. 올린 값이 있는 노선 · 달은 비교 「계획」을 그 값에 맞춤(없는 곳은 지금처럼 전년 기반 추정) ── */
let SPL_PY=null;   // 노선 · 월 전체 실적(필터 없이) — 계획 비율 계산용
function splPy(){const D=SIS.d;if(SPL_PY&&SPL_PY.D===D)return SPL_PY.A;const F=Object.assign(sisF0(),{from:0,to:SIS_N-1});const A=sisAgg(F,(t,i)=>{const s=t==='c'?D.C.s[i]:D.F.s[i],m=t==='c'?D.C.m[i]:D.F.m[i];return D.S[s].rk+'|'+m;},0,SIS_N-1);SPL_PY={D,A};return A;}
const splRows=()=>(DB.sisPlan&&DB.sisPlan.rows)||{};
/* sisPlanK가 부르는 보정: 노선 rk · 계획 달 m(전년 자료 달 + 12)의 배율 {p: 탑승객, r: 매출} 또는 null */
function splAdj(rk,m){const R=splRows(),x=R[rk+'|'+sisYm(m)];if(!x)return null;const A=splPy(),py=A[rk+'|'+(m-12)];if(!py)return null;const pr=py.fare+py.yq;return {p:py.pax>0?x[0]/py.pax:1,r:pr>0?x[1]*1e6/pr:1};}
function splYear(){return SIS.plY||sisYr(SIS_N-1);}
function splBase(y){const D=SIS.d,F=Object.assign(sisF0(),{from:(y-SIS_Y0)*12,to:(y-SIS_Y0)*12+11,cmp:'plan'}),a=Math.max(12,F.from),b=Math.min(SIS_N+11,F.to);   // 그해 12개월의 지금 계획(추정 또는 올린 값)
  const P=sisPlanK(F,(t,i,sh)=>{const s=t==='c'?D.C.s[i]:D.F.s[i],m=(t==='c'?D.C.m[i]:D.F.m[i])+(sh||0);return D.S[s].rk+'|'+sisYm(m);},a,b);return P;}
function sisPl(){const v=$('sisV'),y=splYear(),R=splRows(),n=Object.keys(R).length,yrs=[];for(let k=2024;k<=sisYr(SIS_N-1)+1;k++)yrs.push(k);
  const mine=Object.keys(R).filter(k=>k.split('|')[1].startsWith(y+'-')),P=splBase(y),rts=[...new Set(Object.keys(P).map(k=>k.split('|')[0]))].sort(),ms=Array.from({length:12},(_,i)=>`${y}-${pad(i+1)}`);
  const cell=(rk,ym)=>{const x=R[rk+'|'+ym],p=P[rk+'|'+ym];return x?`<td class="spl1" title="업로드한 계획">${Math.round(x[0]).toLocaleString()}</td>`:p?`<td>${Math.round(p.pax).toLocaleString()}</td>`:'<td>–</td>';};
  v.innerHTML=`<div class="scard"><h4>계획 입력 <small>노선 × 월 탑승객 · 여객매출(백만원)</small></h4>
   <p class="msg">「계획 양식 다운로드」로 받은 CSV를 엑셀에서 수정한 후 CSV로 저장해 업로드하면, 그 노선 · 달의 비교 「계획」이 업로드한 값으로 변경됩니다(보고서 · 요약 · 노선별 모두). 업로드하지 않은 노선 · 달은 지금처럼 전년 실적 기반 추정입니다.</p>
   <div class="sfr"><span class="lb">연도</span>${yrs.map(k=>sisChip('sply',k,k+'년',k===y)).join('')}</div>
   <div class="sfr"><button class="btn" data-spla="tpl">${y}년 계획 양식 다운로드</button><label class="btn bp spl-up">CSV 업로드<input type="file" id="splFile" accept=".csv,text/csv" hidden></label>${n?`<button class="btn" data-spla="clr">${y}년 업로드한 계획 삭제(${mine.length}칸)</button>`:''}</div>
   <div id="splMsg" class="srmsg">${n?`업로드한 계획 ${n.toLocaleString()}칸(노선 · 달)${DB.sisPlan.t?` · 마지막 ${esc(new Date(DB.sisPlan.t).toLocaleString())}`:''}. 진하게 보이는 칸이 업로드한 값입니다.`:'업로드한 계획이 없습니다.'}</div>
   <div class="stw"><table class="stbl" id="splTbl"><thead><tr><th>노선(탑승객)</th>${ms.map(m=>`<th>${+m.slice(5)}월</th>`).join('')}</tr></thead><tbody>${rts.slice(0,120).map(rk=>`<tr><td class="nm">${esc(rk)}</td>${ms.map(m=>cell(rk,m)).join('')}</tr>`).join('')}</tbody></table></div>
   ${rts.length>120?`<p class="msg">노선 ${rts.length}개 중 120개 표시 — 양식에는 전체가 들어 있습니다.</p>`:''}</div>`;}
function splTpl(){const y=splYear(),P=splBase(y),R=splRows();
  admCSV(`계획양식_${y}.csv`,['노선','월','탑승객','여객매출(백만원)'],Object.keys(P).sort().map(k=>{const [rk,ym]=k.split('|'),x=R[k],p=P[k];return [rk,ym,Math.round(x?x[0]:p.pax),(x?x[1]:(p.fare+p.yq)/1e6).toFixed(1)];}));}
/* CSV 한 줄 나누기(따옴표 · 쉼표) */
function splSplit(l){const o=[];let c='',q=false;for(let i=0;i<l.length;i++){const ch=l[i];if(q){if(ch==='"'){if(l[i+1]==='"'){c+='"';i++;}else q=false;}else c+=ch;}else if(ch==='"')q=true;else if(ch===','){o.push(c);c='';}else c+=ch;}o.push(c);return o.map(x=>x.trim());}
function splParse(t){const D=SIS.d,RT=new Set(D.RTS),L=String(t||'').replace(/^\ufeff/,'').split(/\r?\n/).filter(x=>x.trim()),ok={},bad=[];if(!L.length)return {ok,bad:['빈 파일입니다.']};
  const h=splSplit(L[0]).map(x=>x.replace(/\s/g,'')),ix=k=>h.findIndex(x=>x.startsWith(k)),iR=ix('노선'),iM=ix('월'),iP=ix('탑승객'),iV=ix('여객매출');
  if(iR<0||iM<0||iP<0||iV<0)return {ok,bad:['첫 행 제목이 「노선, 월, 탑승객, 여객매출(백만원)」이어야 합니다. 「계획 양식 다운로드」로 받은 파일을 수정해 업로드해 주세요.']};
  const lo=sisYm(12),hi=`${sisYr(SIS_N-1)+1}-12`;
  for(let n=1;n<L.length;n++){const c=splSplit(L[n]),rk=(c[iR]||'').toUpperCase(),ym=(c[iM]||'').replace(/[./]/g,'-').replace(/^(\d{4})-(\d)$/,'$1-0$2'),p=+String(c[iP]||'').replace(/,/g,''),r=+String(c[iV]||'').replace(/,/g,'');
    if(!rk&&!ym)continue;if(!RT.has(rk)){bad.push(`${n+1}번째 줄: 노선 「${rk}」을 찾을 수 없습니다.`);continue;}
    if(!/^\d{4}-\d{2}$/.test(ym)||ym<lo||ym>hi){bad.push(`${n+1}번째 줄: 월 「${c[iM]||''}」은 ${lo} ~ ${hi} 사이의 YYYY-MM이어야 합니다.`);continue;}
    if(!isFinite(p)||p<0||!isFinite(r)||r<0){bad.push(`${n+1}번째 줄: 탑승객 · 여객매출은 0 이상의 숫자여야 합니다.`);continue;}
    ok[rk+'|'+ym]=[Math.round(p),Math.round(r*10)/10];}
  return {ok,bad};}
document.addEventListener('change',e=>{if(e.target.id!=='splFile')return;const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
  if(f.size>2e6){const m=$('splMsg');if(m)m.textContent='파일이 너무 큽니다(2MB까지).';return;}
  f.text().then(async t=>{const {ok,bad}=splParse(t),n=Object.keys(ok).length,m=$('splMsg');
    if(!n){if(m)m.innerHTML=`<span class="ngc">업로드할 수 있는 행이 없습니다.</span> ${bad.slice(0,5).map(esc).join(' ')}`;return;}
    if(bad.length&&!await ask(`${bad.length}행은 형식이 맞지 않아 제외하고, ${n}칸만 계획에 반영하시겠습니까?\n\n${bad.slice(0,5).join('\n')}`))return;
    const P=DB.sisPlan||(DB.sisPlan={rows:{}});P.rows=Object.assign(P.rows||{},ok);P.t=Date.now();dirty();sisRender();
    const m2=$('splMsg');if(m2)m2.textContent=tL(`계획 ${n.toLocaleString()}칸을 반영했습니다${bad.length?` · ${bad.length}행은 형식이 맞지 않아 제외했습니다`:''}. 비교 「계획」에 바로 표시됩니다.`,`${n.toLocaleString()} plan cells applied${bad.length?` · ${bad.length} rows skipped because of their format`:''}. They now appear under the “Plan” comparison.`);}).catch(()=>{const m=$('splMsg');if(m)m.textContent='파일을 읽지 못했습니다.';});});
document.addEventListener('click',async e=>{const b=e.target.closest('#pSis button');if(!b||!SIS.f)return;const d=b.dataset;
  if(d.spfs){SIS.pfS=d.spfs;return sisRender();}
  if(d.spfa==='csv')return spfCsv();
  if(d.spfa==='prn')return spfPrint();
  if(d.spfa==='save'){const c={cask:{},pax:SPF_PAX0,br:{},t:Date.now()};document.querySelectorAll('[data-spfc]').forEach(x=>{const n=+x.value;if(isFinite(n)&&n>0&&n<=500)c.cask[x.dataset.spfc]=n;});
    const px=+(($('spfPax')||{}).value);if(isFinite(px)&&px>=0&&px<=500000)c.pax=px;document.querySelectorAll('[data-spfb]').forEach(x=>{const n=+x.value;if(isFinite(n)&&n>=0&&n<=100000)c.br[x.dataset.spfb]=n;});
    DB.sisCost=c;dirty();return sisRender();}
  if(d.spfa==='reset'){if(!await ask('비용 가정을 가상 기본값으로 되돌리시겠습니까?'))return;delete DB.sisCost;dirty();return sisRender();}
  if(d.sply){SIS.plY=+d.sply;return sisRender();}
  if(d.spla==='tpl')return splTpl();
  if(d.spla==='clr'){const y=splYear(),R=splRows(),ks=Object.keys(R).filter(k=>k.split('|')[1].startsWith(y+'-'));if(!ks.length||!await ask(`${y}년에 업로드한 계획 ${ks.length}칸을 삭제하고 추정 계획으로 되돌리시겠습니까?`))return;ks.forEach(k=>delete R[k]);DB.sisPlan.t=Date.now();dirty();return sisRender();}
});
