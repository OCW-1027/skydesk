/* SkyDesk Revenue v0.22.0 — 기능 묶음 1(화면만): ① 항공권 상세 탭 · 회계 처리 전체 · 교환 이력  ② 마감 일정표(월 마감)  ③ 예외 현황(보고서)
   장부 · 저장은 바뀌지 않음. 값은 docView · closeCheck · 연령 분석 · 심사 상태를 그대로 읽는다 */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{AG,ENT,ACC,AI,PRT,ymFirst,ymLast,dstr}=RV,{esc,N,W,WK,md,mdw,ymK,tbl,A,P}=U;
const pill=(c,t)=>`<span class="pill ${c}">${t}</span>`;

/* ── ① 항공권 상세 탭: 모든 칸을 그려 두고 고른 칸만 보임(인쇄는 전부) ── */
P.dt={i:-1,t:'sum'};
function docTabs(i,L){const X=L.filter(x=>x&&x[3]);if(P.dt.i!==i){P.dt.i=i;P.dt.t='sum';}if(!X.some(x=>x[0]===P.dt.t))P.dt.t='sum';
  return `<div class="dtabs" role="group" aria-label="거래 상세 보기">${X.map(x=>`<button type="button" data-act="set" data-k="dt.t" data-v="${x[0]}" class="${x[0]===P.dt.t?'on':''}" aria-pressed="${x[0]===P.dt.t}"><span>${x[1]}</span>${x[2]?`<b>${x[2]}</b>`:''}</button>`).join('')}</div>${X.map(x=>`<div class="dpan" data-p="${x[0]}"${x[0]===P.dt.t?'':' hidden'}>${x[3]}</div>`).join('')}`;}
const EVN={iss:'발권',chg:'탑승일 변경',fl:'탑승',ofl:'타사 구간 이용',ob:'타사 발권 탑승',rf:'환불',exp:'만료'};
function docGl(v){const {D}=A,ps=v.posts.filter(p=>p.day<=D.T).map((p,k)=>({...p,x:k})).sort((a,b)=>a.day-b.day||a.x-b.x);
  if(!ps.length)return `<section><h2>회계 처리</h2><p class="empty">${v.hd?'보류 중인 거래라 회계 처리가 없습니다.':'아직 회계 처리가 없습니다.'}</p></section>`;
  let dr=0,cr=0;const net=new Map();const rows=ps.map(p=>{if(p.amt>0)dr+=p.amt;else cr-=p.amt;net.set(p.acc,(net.get(p.acc)||0)+p.amt);
    return [{raw:`<td class="nw" data-l="일자">${dstr(p.day)}</td>`},EVN[p.e]||'',`<span class="sm mut">${ACC[p.acc][0]}</span> <span>${ACC[p.acc][1]}</span>`,p.amt>0?W(p.amt):'',p.amt<0?W(-p.amt):''];});
  const nr=[...net].sort((a,b)=>a[0]-b[0]).map(([a,x])=>[`<span class="sm mut">${ACC[a][0]}</span> <span>${ACC[a][1]}</span>`,ACC[a][2],Math.abs(x)<.5?'0':(x>0?W(x):''),Math.abs(x)<.5?'':(x<0?W(-x):'')]);
  return `<section id="docGl"><h2>회계 처리 <span class="sm mut">전표 ${N(ps.length)}행</span></h2>${tbl([{h:'일자',a:'c'},{h:'구분',a:'c'},{h:'계정'},{h:'차변',a:'r'},{h:'대변',a:'r'}],rows,{foot:['<b>합계</b>','','',`<b>${W(dr)}</b>`,`<b>${W(cr)}</b>`]})}
    <h3>이 항공권 전표 기준 계정별 잔액</h3>${tbl([{h:'계정'},{h:'구분',a:'c'},{h:'차변 잔액',a:'r'},{h:'대변 잔액',a:'r'}],nr)}
    <p class="sm mut">이 항공권 한 장에서 발생한 전표입니다. 정산 입금, 타사 정산, 세금 납부는 회차나 월 단위로 처리하므로 이 표에 없습니다.</p></section>`;}
/* 교환 이력: 무효 → 원 항공권 → 교환 발권(또는 번호 유지 변경). 잔여 가치 = 변경일까지 쓰지 않은 쿠폰의 운임 + 유류할증료 + 부가서비스 */
function exPlan(i,v){const {D}=A,vd=D.it[i]===3?null:RV.voidList(D,D.iss[i],D.iss[i]).find(x=>x.i===i)||null,cg=D.it[i]===3?0:D.cg[i];if(!vd&&!cg)return null;
  const val=c=>c.f+c.q+c.a,all=v.cp.reduce((s,c)=>s+val(c),0),o={i,vd,cg,all};if(!cg)return o;
  const kc=D.cgk[i]===1?0:v.h,used=v.cp.filter(c=>c.k<kc&&c.day<cg&&c.st==='F'),usd=used.reduce((s,c)=>s+val(c),0),ad=D.adc[i];
  Object.assign(o,{kc,used:usd,left:all-usd,adc:ad,fee:D.cgf[i],val:all-usd+ad,nu:AG[D.ag[i]].t==='B'?RV.exchNo(i):null,from:D.od[kc][i],to:D.dd[kc][i],now:{F:0,R:0,X:0,O:0}});
  for(const c of v.cp){if(used.includes(c))continue;const s=c.st==='F'||c.st==='R'||c.st==='X'?c.st:'O';o.now[s]+=val(c)+(c.k===kc?ad:0);}return o;}
function docEx(i,v){const {D}=A,x=exPlan(i,v);if(!x)return '';const card=(c,h,no,day,b)=>`<li class="${c}"><b>${h}</b><span class="nw">${no}</span><time>${dstr(day)}</time><em>${b}</em></li>`,no=RV.docNo(D,i);
  const L=[];if(x.vd)L.push(card('off','무효',RV.voidNo(i),x.vd.day,`발권 당일 무효 · ${W(x.vd.gross)}`));L.push(card('','원 항공권',no,D.iss[i],`발권 ${W(x.all)}`));
  if(x.cg)L.push(x.nu?card('new','교환 발권',x.nu,x.cg,`탑승일 ${md(x.from)} → ${md(x.to)}`):card('new','탑승일 변경',no,x.cg,`번호 유지 · ${md(x.from)} → ${md(x.to)}`));
  const n=x.now;
  return `<section id="docEx"><h2>교환 이력</h2><ol class="exl">${L.join('')}</ol>
    ${x.cg?`<div class="g2"><div><h3>교환 시점의 가치</h3>${tbl([{h:'항목'},{h:'금액',a:'r'}],[['발권 금액',W(x.all)],['변경 전 사용분',x.used?'−'+W(x.used):W(0)],['잔여 가치',`<b>${W(x.left)}</b>`],['운임 차액 추가 수납',x.adc?'+'+W(x.adc):W(0)],['교환 후 가치',`<b>${W(x.val)}</b>`]],{cls:'plain'})}</div>
      <div><h3>교환 후 가치의 현재 상태</h3>${tbl([{h:'상태'},{h:'금액',a:'r'}],[['탑승 · 이용',W(n.F)],['환불 대상',W(n.R)],['만료',W(n.X)],['미사용',W(n.O)]],{cls:'plain',foot:['<b>합계</b>',`<b>${W(n.F+n.R+n.X+n.O)}</b>`]})}</div></div>
    <p class="sm mut">금액은 운임, 유류할증료, 부가서비스의 합계이며 세금 · 공항료는 포함하지 않습니다. 변경 수수료 ${W(x.fee)}은 항공권 가치와 별도로 징수합니다. ${x.nu?'항공권 조회와 장부는 원 항공권 번호를 기준으로 합니다.':'직판 항공권은 번호를 변경하지 않고 탑승일만 변경합니다.'}</p>`:'<p class="sm mut">같은 날 무효 처리한 뒤 다시 발권한 항공권입니다. 무효 항공권은 판매로 수신하지 않으므로 장부에 반영하지 않습니다.</p>'}</section>`;}

/* ── ② 마감 일정표: 단계별 기한 · 담당 역할 · 상태. 기한은 월 마감 화면의 날짜(탑승분 +4 · 판매분 +10 · 마감 +11)와 같음 ── */
const CLO={lift:['in',4,'in-err'],sale:['in',10,'in-err'],dsr:['dsr',10,'dsr-chk'],rec:['settle',10,'st-rec'],aud:['audit',10,'au-new'],ver:['acct',11,'ac-ver']};
const roleOf=k=>U.roles().filter(r=>U.permOf(r)[k]===2);
function closePlan(m){const {D,S,L}=A,T0=D.T,last=ymLast(m),cl=RV.isClosed(D,S,m),cd=S.closed[m]?S.closed[m].day:null,R=[];
  const put=(nm,mod,due,go,st,txt)=>R.push({nm,mod,due,go,st,txt,late:st!=='ok'&&st!=='na'&&st!=='chk'&&T0>due?T0-due:0,od:st==='chk'&&T0>due?T0-due:0,left:due-T0});
  for(const x of RV.closeCheck(D,S,L,m)){const c=CLO[x.k];if(!c)continue;put(x.nm,c[0],last+c[1],c[2],cl?'ok':T0<=last&&x.k!=='ver'?'pre':x.ok?(x.warn?'chk':'ok'):'ng',x.txt);}
  put('월 마감','acct',last+11,'close',cl?'ok':T0<=last?'pre':'ng',cl?(cd?md(cd)+' 처리':'마감 완료'):T0<=last?'해당 월 진행 중':'점검 항목 충족 후 처리');
  const G=RV.ccGl(D,S,L,m),old=m<=D.M0-2&&!G.sent;put('회계 시스템 전송','acct',last+12,'rp-cc',G.st==='sent'?(RV.X26.glStat(D,S,L,m).st==='part'?'ng':'ok'):old?'na':G.st==='open'?'pre':'ng',G.st==='sent'?`${md(G.sent.day)} 전송 · ${{ok:'접수 완료',part:'일부 반려 — 재전송 필요'}[RV.X26.glStat(D,S,L,m).st]||'접수 회신 대기'}`:old?'이 데모에 전송 기록 없음':G.st==='open'?'월 마감 후 전송':G.st==='ready'?'전송 대기':'재전송 필요');
  const tx=L.remit.find(r=>r.m===m);if(tx)put('세금 · 공항료 납부','settle',tx.day,'st-tax',tx.paid?'ok':'pre',W(tx.amt));
  const ic=L.ich.filter(r=>r.m===m);if(ic.length)put('타사 정산','settle',ic[0].day,'st-ich',ic[0].paid?'ok':'pre',`순액 ${W(ic.reduce((s,r)=>s+r.net,0))}`);
  return {m,cl,R,late:R.filter(r=>r.late),done:R.filter(r=>r.st==='ok').length};}
const CST={ok:['ok','완료'],chk:['amb','확인 필요 · 마감 가능'],ng:['amb','진행 중'],pre:['','예정'],na:['','기록 없음']};
function closeTable(m){const Q=closePlan(m),w=r=>r.late?pill('red',`${N(r.late)}일 지연`):pill(...CST[r.st]);
  return `<div id="clPlan"><h2>마감 일정표 <span class="sm mut">${Q.R.length}단계 중 ${Q.done}단계 완료</span></h2>${tbl([{h:'단계'},{h:'기한',a:'c'},{h:'담당 역할'},{h:'상태',a:'c'},{h:'내용'}],Q.R.map(r=>[{raw:`<td class="hd" data-l="단계"><a href="#/${r.go}${r.go==='rp-cc'?`?ccm=${m}&ccv=pl`:r.go==='close'?`?cl=${m}`:''}"><b>${r.nm}</b></a></td>`},{raw:`<td class="c nw" data-l="기한">${mdw(r.due)}</td>`},roleOf(r.mod).map(esc).join(' · ')||'—',w(r)+(r.od?` <span class="sm mut nw">처리 기한 ${N(r.od)}일 경과</span>`:'')+(!r.late&&r.st!=='ok'&&r.st!=='na'&&r.left>=0?` <span class="sm mut">${r.left?`${N(r.left)}일 남음`:'오늘'}</span>`:''),{raw:`<td class="sm" data-l="내용">${esc(r.txt)}</td>`}]))}
    <p class="sm mut">기한은 월말을 기준으로 계산한 날짜입니다. 탑승 자료 4일, 판매 · 정산 · 심사 10일, 장부 검증과 마감 11일, 회계 시스템 전송 12일이며 세금 납부와 타사 정산은 다음 달 20일과 25일입니다. 담당 역할은 「역할 · 권한」에서 처리 권한이 있는 본사 역할입니다. 「확인 필요 · 마감 가능」은 남은 건을 익월 조정으로 이월하고 마감할 수 있는 항목이므로 지연으로 집계하지 않습니다.</p></div>`;}

/* ── ③ 예외 현황: 기한을 넘긴 것만 모음(경영 보고용) ── */
const ADM_L=90;
function excPlan(){const {D,S,L}=A,T0=D.T,m1=D.M0-1;
  const ar=[];for(const b of L.batches){const v=RV.arOf(b),d=T0-b.due;if(!(v>=1)||d<=0||ENT[b.e].id==='CASH')continue;ar.push({nm:ENT[b.e].nm,sub:`${md(b.end)} 마감 회차`,v,d,go:'st-rec'});}
  for(const b of (L.x15&&L.x15.cg&&L.x15.cg.bat||[]).filter(b=>b.st==='late'))ar.push({nm:RV.CGA[b.ag]?RV.CGA[b.ag].nm:'CASS',sub:'화물 회차',v:b.amt,d:T0-b.due,go:'st-cgo'});
  ar.sort((a,b)=>b.v-a.v||b.d-a.d);
  const am=new Map();let aN=0,aV=0,aD=0;for(const f of U.liveFs()){if(f.liable!=='ADM')continue;const s=U.fst(f).st;if(s!=='issued'&&s!=='disputed'&&s!=='upheld')continue;const d=T0-f.day;if(d<=ADM_L)continue;const k=D.ag[f.i],r=am.get(k)||{ag:k,n:0,v:0,d:0,dis:0};r.n++;r.v+=f.amt+f.fee;r.d=Math.max(r.d,d);if(s==='disputed')r.dis++;am.set(k,r);aN++;aV+=f.amt+f.fee;aD=Math.max(aD,d);}
  const ad=[...am.values()].sort((a,b)=>b.v-a.v||a.ag-b.ag);
  const ds=U.dsrOpen().filter(o=>o.open&&o.st!=='nil'&&o.st!=='ok'&&o.due!=null&&o.due<T0).map(o=>({ag:o.ag,day:o.day,st:o.st,d:T0-o.due,v:o.cashK||0})).sort((a,b)=>b.d-a.d||a.ag-b.ag);
  const cl=[];for(let m=D.M0-3;m<=m1;m++){if(RV.isClosed(D,S,m))continue;const last=ymLast(m);for(const x of RV.closeCheck(D,S,L,m))if(CLO[x.k]&&(!x.ok||x.warn))cl.push({m,nm:x.nm,txt:x.txt,ok:x.ok,d:T0-(last+CLO[x.k][1]),go:CLO[x.k][2]});}
  const clO=[];for(let m=D.M0-3;m<=m1;m++)if(!RV.isClosed(D,S,m)&&T0>ymLast(m)+11)clO.push({m,d:T0-ymLast(m)-11});
  const bd=[];for(const m of [m1,D.M0])for(const r of RV.ccBudRep(D,S,L,m).rows)if(r.d&&r.dr>=.8)bd.push({m,c:r.c,dr:r.dr,disc:r.disc,lim:r.d,st:r.st});
  return {ar,ad,aN,aV,aD,ds,cl,clO,bd};}
const DST={none:'미작성',draft:'작성 중',sub:'결재 대기',rcv:'검증 대기',ret:'반려'};
function vExc(){const {D}=A,Q=excPlan(),s=(a,f)=>a.reduce((x,y)=>x+f(y),0),mx=(a,f)=>a.length?Math.max(...a.map(f)):0;
  const S=[['ar','입금 지연 채권',Q.ar.length,'개 회차',s(Q.ar,x=>x.v),mx(Q.ar,x=>x.d),'st-age'],['ad',`${ADM_L}일 초과 미회수 ADM`,Q.aN,'건',Q.aV,Q.aD,'au-adm'],['ds','기한 경과 판매 보고',Q.ds.length,'건',s(Q.ds,x=>x.v),mx(Q.ds,x=>x.d),'dsr-stat'],['cl','마감 지연',Q.clO.length,'개월',null,mx(Q.clO,x=>x.d),'close'],['bd','할인 · 무상 한도 80% 이상',Q.bd.length,'건',s(Q.bd,x=>x.disc),0,'rp-cc']];
  A.gridCsv=[`Liberaura_Revenue_예외현황_${dstr(D.T)}.csv`,[['구분','건수','금액','최장 경과일']].concat(S.map(x=>[x[1],x[2],x[4]==null?'':Math.round(x[4]),x[5]||'']))];
  const top=(a,n)=>a.slice(0,n),more=(a,n,go)=>a.length>n?`<p class="sm mut"><span>외 ${N(a.length-n)}건</span> · <a href="#/${go}">전체 보기</a></p>`:'',none=t=>`<p class="done">${t}</p>`;
  return `<div class="bar"><span class="sm mut">${mdw(D.T)} 기준</span><span class="sp"></span><button type="button" class="btn g" data-act="gridCsv">CSV</button><button type="button" class="btn g" data-act="calPrint">인쇄</button></div>
    <div class="exk" id="excK">${S.map(x=>`<a href="#/${x[6]}" class="${x[2]?'bad':'ok'}"><span>${x[1]}</span><b>${x[2]?N(x[2])+x[3]:'없음'}</b><small>${x[2]?[x[4]!=null?`<span>${WK(x[4])}</span>`:'',x[5]?`<span>최장 ${N(x[5])}일</span>`:''].filter(Boolean).join(' · '):'정상'}</small></a>`).join('')}</div>
    <section id="excAr"><h2>입금 지연 채권</h2>${Q.ar.length?tbl([{h:'정산처'},{h:'회차',a:'c'},{h:'미입금액',a:'r'},{h:'경과',a:'r'}],top(Q.ar,8).map(x=>[`<a href="#/${x.go}"><b>${esc(x.nm)}</b></a>`,x.sub,W(x.v),pill(x.d>30?'red':x.d>7?'amb':'',N(x.d)+'일')]))+more(Q.ar,8,'st-age'):none('입금 예정일이 지난 채권이 없습니다.')}
      <p class="sm mut">본사 · 지점의 현금 수납분은 아래 판매 보고에 포함합니다. 화물 회차도 함께 표시합니다.</p></section>
    <section id="excAd"><h2>${ADM_L}일 초과 미회수 ADM <span class="sm mut">판매처별</span></h2>${Q.ad.length?tbl([{h:'판매처'},{h:'건수',a:'r'},{h:'미회수액',a:'r'},{h:'소명 접수 중',a:'r'},{h:'최장 경과',a:'r'}],top(Q.ad,8).map(x=>[`<b>${esc(AG[x.ag].nm)}</b>`,N(x.n)+'건',W(x.v),x.dis?N(x.dis)+'건':'—',N(x.d)+'일']))+(Q.ad.length>8?`<p class="sm mut"><span>외 ${N(Q.ad.length-8)}개 판매처</span> · <a href="#/au-adm">전체 보기</a></p>`:''):none('장기 미회수 ADM이 없습니다.')}
      <p class="sm mut">적발일부터 ${ADM_L}일이 지났는데 수금이나 철회로 종결되지 않은 건입니다(발행, 소명 접수, 확정 상태).</p></section>
    <section id="excDs"><h2>기한 경과 판매 보고</h2>${Q.ds.length?tbl([{h:'판매 부서'},{h:'영업일',a:'c'},{h:'현금 · 계좌이체',a:'r'},{h:'현재 단계',a:'c'},{h:'경과',a:'r'}],top(Q.ds,8).map(x=>[`<a href="#/dsr/${x.ag}-${x.day}"><b>${esc(AG[x.ag].nm)}</b></a>`,mdw(x.day),x.v?W(x.v):'<span class="sm mut">카드 결제분만</span>',pill(x.st==='none'||x.st==='draft'||x.st==='ret'?'red':'amb',DST[x.st]||x.st),N(x.d)+'일']))+more(Q.ds,8,'dsr-stat'):none('입금 기한이 지난 판매 보고가 없습니다.')}</section>
    <section id="excCl"><h2>마감 미충족 · 확인 항목</h2>${Q.cl.length?tbl([{h:'대상 월',a:'c'},{h:'점검 항목'},{h:'판정',a:'c'},{h:'사유'},{h:'기한 대비',a:'c'}],Q.cl.map(x=>[`<b>${ymK(x.m)}</b>`,`<a href="#/${x.go}">${x.nm}</a>`,x.ok?pill('amb','확인 필요 · 마감 가능'):pill('red','미충족'),{raw:`<td class="sm" data-l="사유">${esc(x.txt)}</td>`},x.d>0?(x.ok?`<span class="sm mut">처리 기한 ${N(x.d)}일 경과</span>`:pill('red',N(x.d)+'일 지연')):`<span class="sm mut">${x.d?N(-x.d)+'일 남음':'오늘'}</span>`])):none('마감하지 않은 월의 미충족 · 확인 항목이 없습니다.')}
      ${Q.clO.length?`<p class="note">${Q.clO.map(x=>`<span>${ymK(x.m)} 마감 예정일이 ${N(x.d)}일 지났습니다.</span>`).join(' ')} <a href="#/close">월 마감</a></p>`:''}</section>
    <section id="excBd"><h2>할인 · 무상 한도 80% 이상 부서</h2>${Q.bd.length?tbl([{h:'대상 월',a:'c'},{h:'부서'},{h:'사용액',a:'r'},{h:'한도',a:'r'},{h:'사용률',a:'r'},{h:'상태',a:'c'}],Q.bd.map(x=>[`<b>${ymK(x.m)}</b>`,`<a href="#/rp-cc?ccm=${x.m}&ccv=bud">${esc(RV.ccNm(x.c))}</a>`,W(x.disc),W(x.lim),(x.dr*100).toFixed(1)+'%',x.st===2?pill('red','한도 초과'):pill('amb','주의')])):none('한도 사용률이 80% 이상인 부서가 없습니다.')}</section>`;}
U.X25={docTabs,docGl,docEx,exPlan,closePlan,closeTable,excPlan,vExc};
})();
