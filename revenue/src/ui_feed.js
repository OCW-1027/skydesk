/* SkyDesk Revenue — 화면 ⑥(v0.6): 자료 업로드 · 업로드 자료 분석
   탑승 구간 추출 양식의 파일을 이 브라우저 안에서 읽어(서버 전송 없음) 형식을 검사하고 집계한다. 개인정보 열은 읽지 않는다.
   가상 파일(벨라에어)은 같은 양식으로 다운로드하거나 바로 올릴 수 있고, 올리면 장부의 월별 탑승 수익과 대조한다. */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{dstr,ymOf,ymFirst,ymLast,ymStr}=RV,FD=RV.FEED;
const {$,esc,N,W,WK,ymK,tbl,segSel,A,P,ACT}=U;
P.fd={per:'m1',bad:0,m:0};
const canE=()=>U.me().unit==null&&U.lv('in')>=2,tick=()=>new Promise(r=>setTimeout(r,30));
const PERN={m1:'전월 1개월',m3:'최근 3개월',fw:'최근 3개월 + 향후 예약'};
const perOf=k=>{const D=A.D,m=D.M0;return k==='m1'?[ymFirst(m-1),ymLast(m-1)]:k==='m3'?[ymFirst(m-2),D.T-1]:[ymFirst(m-2),D.T+400];};
const cntOf=k=>{A.fdCnt=A.fdCnt||{};if(A.fdCnt[k]==null){const p=perOf(k);A.fdCnt[k]=RV.feedCount(A.D,p[0],p[1]);}return A.fdCnt[k];};
const fname=(k,bad)=>{const p=perOf(k);return `Liberaura_Revenue_가상추출파일_${dstr(p[0])}_${dstr(Math.min(p[1],A.D.T+400))}${bad?'_오류포함':''}.csv`;};
const mb=b=>b>=1048576?(b/1048576).toFixed(1)+'MB':Math.max(1,Math.round(b/1024))+'KB';
const fmtT=t=>{const d=new Date(t),z=n=>String(n).padStart(2,'0');return `${z(d.getMonth()+1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`;};
/* 저장해 둔 업로드 자료를 처음 한 번 불러옴 */
function load(){if(A.feed!==undefined||A.fdLoading)return;A.fdLoading=1;U.att.get('feed').then(f=>{A.feed=f&&f.meta&&f.dep?f:null;A.fdLoading=0;U.render();});}
const logIt=m=>{(A.S.log=A.S.log||[]).push({t:Date.now(),m,u:A.S.me});if(A.S.log.length>300)A.S.log.shift();U.saveS();};

/* 읽기: 파일은 조각 단위로 읽어 큰 파일도 처리. 인코딩은 UTF-8이 아니면 EUC-KR(CP949)로 읽음 */
async function ingest(src){if(A.fdBusy||!canE())return;A.fdBusy=1;A.fdErr='';U.render();await tick();
  const D=A.D,ps=RV.feedParser({T:D.T,map:A.fdMap}),prog=m=>{const e=$('#fdProg');if(e)e.textContent=m;};let name,size=0,enc='UTF-8',F;
  try{
    if(src.file){const f=src.file;name=f.name;size=f.size;const hd=new Uint8Array(await f.slice(0,65536).arrayBuffer());
      try{new TextDecoder('utf-8',{fatal:true}).decode(hd,{stream:true});}catch(e){enc='EUC-KR';}
      const dec=new TextDecoder(enc.toLowerCase());
      if(f.stream){const rd=f.stream().getReader();let done=0,k=0;for(;;){const x=await rd.read();if(x.done)break;ps.push(dec.decode(x.value,{stream:true}));done+=x.value.length;if(++k%8===0){prog(`파일을 읽는 중 — ${Math.round(done/size*100)}%`);await new Promise(r=>setTimeout(r,0));}}ps.push(dec.decode());}
      else ps.push(dec.decode(await f.arrayBuffer()));}
    else{const p=perOf(src.gen.per);name=fname(src.gen.per,src.gen.bad);RV.feedExport(D,{from:p[0],to:p[1],bad:src.gen.bad},s=>{size+=s.length;ps.push(s);});}
    F=ps.end();
  }catch(e){A.fdBusy=0;A.fdErr=e&&e.message==='NOHEAD'?'열 이름 행을 찾지 못했습니다. 출발일 · 편명 · 출발 공항 · 도착 공항 · 운임 수익에 해당하는 열 이름이 파일의 처음 40행 안에 있어야 합니다.':'파일을 읽는 중 오류가 발생했습니다. CSV 형식인지 확인해 주십시오.';U.render();return;}
  F.meta.name=name;F.meta.size=size;F.meta.enc=enc;F.meta.t=Date.now();A.feed=F;A.fdSrc=src;A.fdBusy=0;P.fd.m=0;await U.att.put('feed',F);
  logIt(`자료 파일 「${name}」을 읽었습니다(자료 ${N(F.meta.lines)}행 · 분석 반영 ${N(F.n)}행).`);U.render();U.toast(`파일을 읽었습니다 — 자료 ${N(F.meta.lines)}행 중 ${N(F.n)}행을 분석에 반영했습니다.`);}
ACT.fdGen=()=>{const p=perOf(P.fd.per),parts=['﻿'],st=RV.feedExport(A.D,{from:p[0],to:p[1],bad:P.fd.bad},s=>parts.push(s)),a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(parts,{type:'text/csv'}));a.download=fname(P.fd.per,P.fd.bad);document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);U.toast(`가상 파일을 다운로드했습니다(${N(st.rows)}행).`);};
ACT.fdGenUp=()=>{A.fdMap=null;ingest({gen:{per:P.fd.per,bad:P.fd.bad}});};
ACT.fdBad=()=>{P.fd.bad=P.fd.bad?0:1;U.render();};
ACT.fdDel=()=>{const nm=A.feed&&A.feed.meta.name;A.feed=null;A.fdSrc=null;A.fdMap=null;A.fdErr='';U.att.put('feed',null);logIt(`업로드 자료 「${nm}」을 삭제했습니다.`);U.render();U.toast('업로드 자료를 삭제했습니다.');};
document.addEventListener('change',e=>{const t=e.target;if(t.id==='fdFile'){const f=t.files&&t.files[0];t.value='';if(f){A.fdMap=null;ingest({file:f});}return;}
  const s=t.closest&&t.closest('select[data-fmap]');if(s&&A.fdSrc&&canE()){A.fdMap=Object.assign({},A.fdMap||{});A.fdMap[s.dataset.fmap]=+s.value;ingest(A.fdSrc);}});
Object.assign(U.WR,{fdGenUp:'in',fdDel:'in'});

const NEED=['선택','권장','필수'];
/* 열 매칭 표: 올린 파일이 없으면 기본 양식 기준으로 표시 */
function mapTbl(meta,edit){const cols=meta.cols,map=meta.map,auto=meta.auto;
  return tbl([{h:'표준 항목',w:'22%'},{h:'필요도',a:'c',w:'12%'},{h:'파일의 열'},{h:'보관',a:'c',w:'16%'}],FD.FSTD.map(s=>{const j=map[s[0]],st=j==null?(s[2]===2?'<span class="pill red">없음</span>':'<span class="pill">없음</span>'):'';
    const sel=edit?`<select data-fmap="${s[0]}" aria-label="${s[1]} 열"><option value="-1">(사용 안 함)</option>${cols.map((c,k)=>c&&!FD.PII.test(FD.norm(c))?`<option value="${k}"${j===k?' selected':''}>${esc(c)}</option>`:'').join('')}</select>`:(j==null?st:`<code>${esc(cols[j])}</code>${auto[s[0]]===j?'':' <span class="pill blu">지정</span>'}`);
    return [`<b>${s[1]}</b>`,`<span class="pill ${s[2]===2?'amb':''}">${NEED[s[2]]}</span>`,sel,s[4]?'집계에 사용':'<span class="mut">검사 후 폐기</span>'];}),{cls:'plain'});}
function vUp(){load();const E=canE(),F=A.feed,D=A.D,n=cntOf(P.fd.per),est=n*257;
  const gen=`<section><h2>가상 추출 파일 <span class="sm mut">벨라에어(가상 항공사)</span></h2>
    <p>예약 · 발권 시스템의 탑승 구간 추출 보고서와 같은 열 구조(머리말 5행 · 열 이름 1행 · 45개 열)로 만든 가상 파일입니다. 승객 · 예약번호 · 판매처 · 금액은 모두 이 데모에서 생성한 가상 값입니다.</p>
    <div class="bar">${segSel('fd.per',Object.keys(PERN).map(k=>[k,PERN[k]]),P.fd.per)}<button type="button" class="tg${P.fd.bad?' on':''}" data-act="fdBad" aria-pressed="${!!P.fd.bad}">오류 포함${P.fd.bad?' ✓':''}</button></div>
    <p class="sm mut">${PERN[P.fd.per]} — 약 ${N(n)}행 · ${mb(est)}. 「오류 포함」을 선택하면 검사 기능 시연용으로 필수 값 누락 · 날짜 오류 · 중복 행 등을 일정 간격으로 포함합니다.${est>60e6?' 큰 파일이므로 PC 사용을 권장합니다.':''}</p>
    <div class="bar"><button type="button" class="btn g" data-act="fdGen">가상 파일 다운로드</button>${E?'<button type="button" class="btn" data-act="fdGenUp">가상 파일 업로드</button>':''}</div></section>`;
  const up=`<section><h2>파일 업로드</h2><p>추출 파일(CSV)을 선택하면 형식을 검사하고 집계합니다. 파일은 <b>이 브라우저 안에서만</b> 읽으며 서버로 전송하지 않습니다. 이름 · 생년월일 · 성별 · 국적 · 좌석 열은 읽지 않고, 예약번호 · 승객 번호 · 항공권 번호는 중복과 형식 검사에만 사용하고 보관하지 않습니다.</p>
    ${A.fdBusy?'<p class="note" id="fdProg" role="status">파일을 읽는 중입니다. 잠시 기다려 주십시오.</p>':E?`<div class="bar"><label class="btn" for="fdFile">파일 선택</label><input type="file" id="fdFile" accept=".csv,.CSV,text/csv" class="vh">${F?'<button type="button" class="btn q" data-act="fdDel">업로드 자료 삭제</button>':''}</div>`:''}
    ${A.fdErr?`<p class="ferr" role="alert">${A.fdErr}</p>`:''}</section>`;
  if(!F)return gen+up+`<section><h2>양식 안내</h2><p class="sm mut">열 이름이 아래와 같거나 동일한 의미이면 자동으로 인식합니다. 열 이름이 다른 파일은 업로드한 뒤 「파일의 열」에서 직접 지정합니다.</p>${mapTbl({cols:FD.COLS,map:autoOf(FD.COLS),auto:autoOf(FD.COLS)},false)}
    <p class="sm mut">읽지 않는 개인정보 열: ${FD.COLS.filter(c=>FD.PII.test(FD.norm(c))).join(' · ')}. 열의 의미(운임 수익 · 부가 · 수수료 · 세금 · 환산율)는 일반적인 해석을 적용한 것이며, 실제 자료에 적용할 때는 원 시스템의 설명서로 확인해야 합니다.</p></section>`;
  const M=F.meta,is=Object.keys(F.iss).sort((a,b)=>(FD.ISSH[b]?1:0)-(FD.ISSH[a]?1:0)||F.iss[b].n-F.iss[a].n),nw=is.filter(k=>!FD.ISSH[k]).reduce((s,k)=>s+F.iss[k].n,0);
  return gen+up+`<section><h2>읽기 결과 <span class="sm mut"><span data-noi18n>${esc(M.name)}</span> · ${mb(M.size)} · ${fmtT(M.t)}</span></h2>
    ${U.sumBar([['자료 행',N(M.lines)+'행',M.from?`조회 기간 ${dstr(M.from)} ~ ${dstr(M.to)}`:''],['분석 반영',N(F.n)+'행',M.lo?`출발일 ${dstr(M.lo)} ~ ${dstr(M.hi)}`:''],['오류(제외)',N(M.skip)+'행',M.skip?'아래 내역 확인':'없음'],['경고(포함)',N(nw)+'건',''],['자료 구분',M.virtual?'가상 자료':'외부 자료',M.enc]])}
    ${M.miss.length?`<p class="ferr">필수 항목의 열을 찾지 못했습니다: ${M.miss.join(' · ')}. 아래 「열 매칭」에서 지정해 주십시오.</p>`:''}
    <div class="bar"><a class="btn" href="#/in-feed">업로드 자료 분석</a></div>
    <h3>오류 · 경고</h3>${is.length?tbl([{h:'구분',a:'c',w:'90px'},{h:'내용'},{h:'건수',a:'r',w:'110px'},{h:'행 번호(처음 5건)'},{h:'처리',a:'c',w:'130px'}],is.map(k=>[FD.ISSH[k]?'<span class="pill red">오류</span>':'<span class="pill amb">경고</span>',FD.ISSN[k],N(F.iss[k].n)+'건',F.iss[k].rows.map(r=>N(r)).join(' · '),FD.ISSH[k]?'분석에서 제외':'분석에 포함']),{cls:'plain'}):'<p class="done">오류와 경고가 없습니다.</p>'}
    <p class="sm mut">행 번호는 파일의 행 번호입니다. 오류 행은 원 시스템에서 다시 추출하거나 수정한 뒤 다시 업로드합니다.${F.iss.sci?' 항공권 번호의 지수 표기는 표 계산 프로그램에서 저장하는 과정에서 발생하므로, 원 시스템에서 문자 형식으로 다시 추출해야 합니다.':''}</p>
    <h3>열 매칭</h3>${mapTbl(M,E&&!!A.fdSrc)}
    <p class="sm mut">${E&&A.fdSrc?'「파일의 열」을 변경하면 즉시 다시 읽습니다.':'열 매칭을 변경하려면 파일을 다시 업로드해 주십시오.'} 읽지 않은 개인정보 열: ${M.pii.length?'<span data-noi18n>'+M.pii.map(esc).join(' · ')+'</span>':'없음'}. 사용하지 않은 열 ${M.unused.length}개${M.unused.length?': <span data-noi18n>'+M.unused.slice(0,24).map(esc).join(' · ')+'</span>':''}.</p></section>`;}
function autoOf(cols){const nm=cols.map(FD.norm),o={};for(const s of FD.FSTD){const j=nm.findIndex((x,c)=>s[3].includes(x)&&!Object.values(o).includes(c));if(j>=0)o[s[0]]=j;}return o;}

function vFeed(){load();const F=A.feed,D=A.D;if(A.feed===undefined)return '<p class="empty">업로드 자료를 불러오는 중입니다.</p>';
  if(!F)return '<p class="empty">업로드 자료가 없습니다. <a href="#/in-up">자료 업로드</a>에서 가상 파일을 업로드하거나 추출 파일을 선택해 주십시오.</p>';
  const all=RV.feedStats(F,D.T),ms=all.months.map(x=>x.m);if(P.fd.m&&!ms.includes(+P.fd.m))P.fd.m=0;const m=+P.fd.m,S=m?RV.feedStats(F,D.T,m):all,t=S.tot,sum=o=>o.rev+o.yq+o.fee;
  const pc=(a,b)=>b?(a/b*100).toFixed(1)+'%':'—',grp=(L,h,top)=>tbl([{h},{h:'구간',a:'r'},{h:'운임 수익',a:'r'},{h:'비중',a:'r'}],L.slice(0,top||12).map(x=>[`<b>${esc(x.k)}</b>`,N(x.n),W(Math.round(x.rev)),pc(x.rev,t.rev)]),{cls:'plain'});
  const mrows=all.months.map(x=>[{raw:`<td class="hd c" data-l="월"><b>${ymK(x.m)}</b></td>`},N(x.fl.n),W(Math.round(x.fl.rev)),W(Math.round(x.fl.yq)),W(Math.round(x.fl.fee)),`<b>${W(Math.round(sum(x.fl)))}</b>`,x.bk.n?N(x.bk.n):'—',x.bk.n?W(Math.round(sum(x.bk))):'—']);
  A.gridCsv=['Liberaura_Revenue_업로드자료_월별집계.csv',[['월','탑승 구간','운임 수익','유류할증료','부가수수료','합계','예약 구간','예약 금액']].concat(all.months.map(x=>[ymStr(x.m),x.fl.n,Math.round(x.fl.rev),Math.round(x.fl.yq),Math.round(x.fl.fee),Math.round(sum(x.fl)),x.bk.n,Math.round(sum(x.bk))]))];
  let rec='';
  if(F.meta.virtual){const R=RV.feedRecon(D,A.L,F),ng=R.filter(x=>!x.ok&&!x.part).length,lm=D.liftMiss.filter(x=>!A.S.lift[x.id]).length,hs=D.holds.filter(h=>!A.S.rel[h.id]).length;
    rec=`<section><h2>장부 대조 <span class="sm mut">탑승분 — 운임 + 유류할증료 + 부가서비스</span></h2>
      ${tbl([{h:'월',a:'c'},{h:'파일 구간',a:'r'},{h:'장부 구간',a:'r'},{h:'파일 금액',a:'r'},{h:'장부 금액',a:'r'},{h:'차이',a:'r'},{h:'결과',a:'c'}],R.map(x=>[{raw:`<td class="hd c" data-l="월"><b>${ymK(x.m)}</b></td>`},N(x.fn),N(x.ln),W(Math.round(x.fa)),W(Math.round(x.la)),`<span class="${x.ok||x.part?'':'neg'}">${W(Math.round(x.d))}</span>`,x.part?'<span class="pill">부분 기간</span>':x.ok?'<span class="pill ok">일치</span>':'<span class="pill red">불일치</span>']))}
      <p class="sm mut">일치 = 구간 수가 같고 금액 차이가 환산 반올림 허용 범위 이내(외화 금액을 소수 둘째 자리로 표시하는 과정에서 발생하는 차이, 월별 최대 ${W(Math.max(0,...R.map(x=>x.tol)))}). 부분 기간 = 파일이 해당 월의 일부만 포함하여 대조하지 않음.</p>
      ${ng?`<p class="note warn"><b>불일치 ${ng}개월</b> 파일에는 있으나 장부에 반영되지 않은 구간이 있습니다.${lm?` 탑승 자료 미수신 ${lm}편`:''}${lm&&hs?' ·':''}${hs?` 보류 중인 판매 자료 ${hs}건`:''}${lm||hs?` — <a href="#/in-err">수신 오류 · 보류</a>에서 처리하면 일치합니다.`:''}${F.iss.neg||M0bad(F)?' 「오류 포함」 견본은 금액을 의도적으로 변경한 행이 있어 차이가 발생합니다.':''}</p>`:''}</section>`;}
  else rec=`<section><h2>장부 대조</h2><p class="note">외부 자료입니다. 이 데모의 장부는 가상 항공사 기준이므로 대조하지 않습니다. 실제 적용 시에는 위 월별 집계를 기존 시스템의 월별 탑승 수익과 대조합니다.</p></section>`;
  return `<div class="bar">${segSel('fd.m',[[0,'전체']].concat(ms.map(x=>[x,ymK(x)])),m)}</div>
    ${U.sumBar([['구간',N(t.n),`탑승 ${N(S.fl.n)} · 예약 ${N(S.bk.n)}`],['운항 편',N(S.nf)+'편',''],['운임 수익',WK(t.rev),''],['유류할증료',WK(t.yq),''],['부가 · 수수료',WK(t.fee),''],['세금 · 공항료',WK(t.tax),'수익 아님(예수금)']])}
    <p class="sm mut"><span data-noi18n>${esc(F.meta.name)}</span> · 자료 ${N(F.meta.lines)}행 중 ${N(F.n)}행 반영 · 금액은 기준 통화 환산액(금액 × 환산율). 탑승 = 출발일이 기준일(${dstr(D.T)}) 이전, 예약 = 기준일 이후. <a href="#/in-up">읽기 결과 · 열 매칭</a></p>
    <section><h2>월별 집계</h2><div class="bar"><button type="button" class="btn g" data-act="gridCsv">CSV</button></div>${tbl([{h:'월',a:'c'},{h:'탑승 구간',a:'r'},{h:'운임 수익',a:'r'},{h:'유류할증료',a:'r'},{h:'부가 · 수수료',a:'r'},{h:'합계',a:'r'},{h:'예약 구간',a:'r'},{h:'예약 금액',a:'r'}],mrows)}
      <p class="sm mut">예약 금액은 판매는 되었으나 아직 운송하지 않은 금액으로, 선수금에 해당합니다.</p></section>${rec}
    <section><h2>노선별 <span class="sm mut">${m?ymK(m):'전체'} · 상위 12</span></h2>${tbl([{h:'노선'},{h:'구간',a:'r'},{h:'운임 수익',a:'r'},{h:'구간당 운임',a:'r'},{h:'비중',a:'r'}],S.rtL.slice(0,12).map(x=>[`<b>${esc(x.k)}</b>`,N(x.n),W(Math.round(x.rev)),W(Math.round(x.rev/x.n)),pc(x.rev,t.rev)]),{cls:'plain'})}</section>
    <section><div class="g2"><div><h2>판매 경로별</h2>${grp(S.chL,'판매 경로')}</div><div><h2>판매 방식별</h2>${grp(S.meL,'판매 방식')}</div></div></section>
    <section><div class="g2"><div><h2>판매처 <span class="sm mut">상위 10</span></h2>${grp(S.ogL,'판매처',10)}</div><div><h2>통화별</h2>${grp(S.cuL,'예약 통화')}
      <h2 style="margin-top:22px">예약 시점</h2>${tbl([{h:'출발 전'},{h:'구간',a:'r'},{h:'비중',a:'r'}],['7일 이내','8 ~ 30일','31 ~ 90일','91일 이상','예약일 없음'].map((h,k)=>[h,N(S.lead[k]),pc(S.lead[k],t.n)]).filter((r,k)=>k<4||S.lead[4]),{cls:'plain'})}</div></div></section>
    <section><div class="g2"><div><h2>승객 유형별</h2>${grp(S.ptL,'승객 유형')}</div><div><h2>예약 등급별</h2>${grp(S.clL,'예약 등급')}</div></div></section>`;}
const M0bad=F=>/_오류포함/.test(F.meta.name||'');
U.FEED={vUp,vFeed,ingest};
})();
