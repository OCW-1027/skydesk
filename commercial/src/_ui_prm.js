/* ══════════ 3.95.0 D2 홍보 · 마케팅 — 한눈에 · 캠페인(특가 · 프로모션) · 콘텐츠 일정(작성 → 결재 → 게시) ══════════
   서버 mk/*(권한 mkt: 2 조회 · 3 편집 · 4 승인). 캠페인 성과는 「영업 실적 분석」의 가상 실적(SIS)으로 탑승 기간 노선 실적을 전년과 비교 */
const PRM={tab:'sum',camp:[],cont:[],lv:0,me:'',ld:0,err:'',cf:'',tf:'',tk:'',busy:0};
const PRM_CK={sale:'특가',promo:'프로모션',event:'이벤트',tie:'제휴'},PRM_CH={web:'홈페이지',app:'앱',ota:'OTA',agt:'여행사',gds:'GDS',call:'콜센터',apt:'공항'},PRM_CST={plan:'기획',run:'진행 중',done:'종료',cancel:'취소'};
const PRM_TK={pr:'보도자료',sns:'SNS',news:'뉴스레터'},PRM_SNS={ig:'Instagram',x:'X',fb:'Facebook',yt:'YouTube',blog:'블로그',line:'LINE',kakao:'카카오톡',tiktok:'TikTok'},PRM_LANG={ko:'한국어',ja:'일본어',en:'영어',zh:'중국어'};
const PRM_TST={draft:'작성 중',req:'결재 요청',ok:'승인',rej:'반려',pub:'게시 완료'},PRM_PILL={plan:'p-tmp',run:'p-wd',done:'p-done',cancel:'p-rej',draft:'p-tmp',req:'p-wd',ok:'p-done',rej:'p-rej',pub:'p-done'};
const prmTd=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10),prmAdd=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
const prmDw=d=>'일월화수목금토'[new Date(d+'T00:00:00Z').getUTCDay()],prmMd=d=>d?`${+d.slice(5,7)}/${+d.slice(8)}`:'',prmRg=(a,b)=>a?`${prmMd(a)} ~ ${prmMd(b)}${a.slice(0,4)!==prmTd().slice(0,4)?` (${a.slice(0,4)})`:''}`:'–';
const prmChips=(k,cur,L,multi)=>`<span class="wkchips">${L.map(([v,l])=>`<button type="button" class="wkpick sm" data-pm="chip" data-k="${k}" data-v="${v}"${multi?' data-multi="1"':''} aria-pressed="${multi?String((cur||[]).includes(v)):String(String(cur)===String(v))}">${l}</button>`).join('')}</span>`;
const prmPill=st=>`<span class="gwpill ${PRM_PILL[st]||''}">${(PRM_CST[st]||PRM_TST[st]||st)}</span>`;
const prmWon=(v,c)=>c==='JPY'?`${Math.round(v).toLocaleString()}엔`:c==='USD'?`USD ${(+v).toLocaleString()}`:`${Math.round(v).toLocaleString()}원`;
async function prmLoad(){const [a,b]=await Promise.all([gApi('GET','mk/list?kind=camp'),gApi('GET','mk/list?kind=cont')]);if(!a.ok||!b.ok){PRM.err=(a.ok?b:a).err||'불러오지 못했습니다.';return;}PRM.err='';PRM.camp=a.rows;PRM.cont=b.rows;PRM.lv=a.lv;PRM.me=a.me;PRM.ld=Date.now();}
async function prmOpen(){const el=$('prmBody');if(!el)return;if(!PRM.ld){el.innerHTML='<p class="msg">불러오는 중…</p>';await prmLoad();}prmDraw();}
function prmDraw(){const el=$('prmBody');if(!el)return;const T=[['sum','한눈에'],['camp','캠페인'],['cont','콘텐츠 일정']];
  const head=`<div class="prmhd"><h2>홍보 · 마케팅</h2><div class="prmtabs">${T.map(([k,l])=>`<button type="button" class="wkpick" data-pm="tab" data-v="${k}" aria-pressed="${PRM.tab===k}">${l}</button>`).join('')}</div></div>`;
  if(PRM.err){el.innerHTML=head+`<p class="msg apwarn">${esc(PRM.err)}</p>`;return;}
  el.innerHTML=head+(PRM.tab==='camp'?prmCampHtml():PRM.tab==='cont'?prmContHtml():prmSumHtml());}
/* 한눈에 */
function prmSumHtml(){const td=prmTd(),w1=prmAdd(td,14),run=PRM.camp.filter(c=>c.st==='run'),up=PRM.cont.filter(c=>c.d>=td&&c.d<=w1&&c.st!=='pub').sort((a,b)=>(a.d+a.tm)<(b.d+b.tm)?-1:1),req=PRM.cont.filter(c=>c.st==='req'),rej=PRM.cont.filter(c=>c.st==='rej');
  const card=(l,v,s)=>`<div><span>${l}</span><b>${v}</b>${s?`<small>${s}</small>`:''}</div>`;
  return `<section class="fmsec"><div class="pdsum prmsum">${card('진행 중 캠페인',run.length+'건',run.length?`가장 먼저 끝남 ${prmMd(run.map(c=>c.sd1).sort()[0])}`:'')}${card('2주 안 게시 예정',up.length+'건','')}${card('결재 대기',req.length+'건',PRM.lv>=4&&req.length?'승인 · 반려할 콘텐츠가 있습니다':'')}${card('반려',rej.length+'건',rej.length?'고쳐서 다시 올려 주세요':'')}</div>
    <h3>진행 중 캠페인</h3>${run.length?`<ul class="prmlist">${run.map(c=>{const left=Math.round((Date.parse(c.sd1)-Date.parse(td))/864e5);return `<li><button type="button" class="prmitem" data-pm="camp" data-id="${esc(c.id)}"><b>${esc(c.nm)}</b><span>${PRM_CK[c.ck]||''} · 판매 ${prmRg(c.sd0,c.sd1)}${left>=0?` · ${left}일 남음`:''}${c.rts.length?` · ${esc(c.rts.slice(0,4).join(' · '))}${c.rts.length>4?' 외':''}`:''}</span></button></li>`;}).join('')}</ul>`:'<p class="msg">진행 중인 캠페인이 없습니다.</p>'}
    <h3>2주 안 게시 예정 콘텐츠</h3>${up.length?prmContList(up):'<p class="msg">2주 안에 게시할 콘텐츠가 없습니다.</p>'}</section>`;}
/* 캠페인 */
function prmCampHtml(){const L=PRM.camp.filter(c=>!PRM.cf||c.st===PRM.cf);
  const low=c=>{const f=(c.fares||[]).slice().sort((a,b)=>a.amt-b.amt)[0];return f?`${prmWon(f.amt,f.cur)}${f.ow?'':' (왕복)'}`:'–';};
  return `<section class="fmsec"><div class="prmbar">${prmChips('cf',PRM.cf,[['','전체'],['plan','기획'],['run','진행 중'],['done','종료'],['cancel','취소']])}${PRM.lv>=3?'<button type="button" class="btn pri" data-pm="cnew">새 캠페인</button>':''}</div>
    ${L.length?`<table class="mytbl pdtbl prmtbl"><thead><tr><th>캠페인</th><th>구분</th><th>판매 기간</th><th>탑승 기간</th><th>노선</th><th>최저 운임</th><th>좌석</th><th>판매 채널</th><th>상태</th></tr></thead><tbody>${L.map(c=>`<tr data-pm="camp" data-id="${esc(c.id)}" tabindex="0"><td data-l="캠페인"><b>${esc(c.nm)}</b></td><td data-l="구분">${PRM_CK[c.ck]||''}</td><td data-l="판매 기간" class="nw">${prmRg(c.sd0,c.sd1)}</td><td data-l="탑승 기간" class="nw">${prmRg(c.td0,c.td1)}</td><td data-l="노선"><small>${esc((c.rts||[]).join(' · ')||'전 노선')}</small></td><td data-l="최저 운임" class="pdnum">${esc(low(c))}</td><td data-l="좌석" class="pdnum">${c.seats?c.seats.toLocaleString()+'석':'–'}</td><td data-l="판매 채널"><small>${(c.ch||[]).map(v=>PRM_CH[v]).join(' · ')||'–'}</small></td><td data-l="상태">${prmPill(c.st)}</td></tr>`).join('')}</tbody></table>`:'<p class="msg">조건에 맞는 캠페인이 없습니다.</p>'}</section>`;}
/* 캠페인 성과 — 영업 실적 분석(가상 실적) 탑승 기간 노선 실적 vs 전년 */
function prmPerf(c){try{if(typeof SIS==='undefined'||typeof sisBuild!=='function')return null;if(!SIS.d)SIS.d=sisBuild();}catch(e){return null;}
  const D=SIS.d,mi=d=>(+d.slice(0,4)-SIS_Y0)*12+(+d.slice(5,7)-1),a0=c.td0||c.sd0,b0=c.td1||c.sd1;if(!a0)return null;let a=mi(a0),b=Math.min(mi(b0),SIS_N-1);if(a>SIS_N-1)return {none:1,a0,b0};
  const R=(c.rts||[]).map(r=>{const [x,y]=r.split('-');return D.RTS.includes(r)?r:D.RTS.includes(y+'-'+x)?y+'-'+x:null;}).filter(Boolean),F=Object.assign(sisF0(),{rts:R.length?R:[]});
  if((c.rts||[]).length&&!R.length)return {nort:1};
  const key=(t,i)=>D.S[D.F.s[i]].rk,cur=sisAgg(F,key,a,b),prv=a-12>=0?sisAgg(F,key,a-12,b-12):{};
  const rows=Object.keys(cur).sort().map(k=>({rk:k,x:cur[k],p:prv[k]||null})),sum=o=>Object.values(o).reduce((s,x)=>({pax:s.pax+x.pax,seat:s.seat+x.seat,rev:s.rev+x.fare+x.yq}),{pax:0,seat:0,rev:0});
  return {rows,t:sum(cur),tp:sum(prv),a,b,cut:mi(b0)>SIS_N-1};}
function prmPerfHtml(c){const P=prmPerf(c);if(!P)return '';if(P.none)return '<p class="msg">탑승 기간의 실적이 아직 없습니다(실적 자료는 2026년 11월까지).</p>';if(P.nort)return '<p class="msg">영업 실적 자료에 없는 노선입니다.</p>';
  const pct=(x,y)=>y?`${x>=y?'+':''}${((x/y-1)*100).toFixed(1)}%`:'–',m=v=>Math.round(v/1e6).toLocaleString(),lf=x=>x.seat?(x.pax/x.seat*100).toFixed(1)+'%':'–',ym=i=>`${SIS_Y0+Math.floor(i/12)}년 ${i%12+1}월`;
  return `<h4>성과 — 탑승 기간 노선 실적(영업 실적 분석의 가상 실적, 전년 같은 기간 대비)</h4><p class="msg">${ym(P.a)} ~ ${ym(P.b)}${P.cut?' · 2026년 11월까지만 집계':''}${c.gPax?` · 목표 탑승객 ${c.gPax.toLocaleString()}명 대비 캠페인 노선 전체 증가분 ${(P.t.pax-P.tp.pax).toLocaleString()}명`:''}</p>
    <table class="mytbl pdtbl prmperf"><thead><tr><th>노선</th><th>탑승객</th><th>전년 대비</th><th>탑승률</th><th>여객매출(백만원)</th><th>전년 대비</th></tr></thead><tbody>${P.rows.map(r=>`<tr><td data-l="노선"><b>${esc(r.rk)}</b></td><td data-l="탑승객" class="pdnum">${r.x.pax.toLocaleString()}</td><td data-l="전년 대비" class="pdnum">${r.p?pct(r.x.pax,r.p.pax):'–'}</td><td data-l="탑승률" class="pdnum">${lf(r.x)}</td><td data-l="여객매출" class="pdnum">${m(r.x.fare+r.x.yq)}</td><td data-l="전년 대비" class="pdnum">${r.p?pct(r.x.fare+r.x.yq,r.p.fare+r.p.yq):'–'}</td></tr>`).join('')}
    <tr class="prmtot"><td data-l="노선"><b>합계</b></td><td data-l="탑승객" class="pdnum">${P.t.pax.toLocaleString()}</td><td data-l="전년 대비" class="pdnum">${pct(P.t.pax,P.tp.pax)}</td><td data-l="탑승률" class="pdnum">${lf(P.t)}</td><td data-l="여객매출" class="pdnum">${m(P.t.rev)}</td><td data-l="전년 대비" class="pdnum">${pct(P.t.rev,P.tp.rev)}</td></tr></tbody></table>`;}
function prmCamp(id){const c=PRM.camp.find(x=>x.id===id);if(!c)return;const ed=PRM.lv>=3,del=ed&&(c.st==='plan'||PRM.lv>=4),CT=PRM.cont.filter(x=>x.camp===c.id);
  msgDlg(c.nm,`<div class="prmdet" data-keep="1"><p class="msg">${prmPill(c.st)} ${PRM_CK[c.ck]||''}${c.code?` · 캠페인 코드 <b>${esc(c.code)}</b>`:''}${c.demo?' · 시연 자료':''}</p>
    <dl class="prmdl"><dt>판매 기간</dt><dd>${prmRg(c.sd0,c.sd1)}</dd><dt>탑승 기간</dt><dd>${prmRg(c.td0,c.td1)}</dd><dt>노선</dt><dd>${esc((c.rts||[]).join(' · ')||'전 노선')}</dd><dt>운임</dt><dd>${(c.fares||[]).map(f=>`${esc(f.cls)} ${prmWon(f.amt,f.cur)}${f.ow?'(편도)':'(왕복)'}`).join(' · ')||'–'}</dd><dt>좌석</dt><dd>${c.seats?c.seats.toLocaleString()+'석':'–'}</dd><dt>판매 채널</dt><dd>${(c.ch||[]).map(v=>PRM_CH[v]).join(' · ')||'–'}</dd><dt>예산</dt><dd>${c.bud?prmWon(c.bud,'KRW'):'–'}</dd><dt>목표</dt><dd>${c.gPax?`탑승객 ${c.gPax.toLocaleString()}명`:''}${c.gRev?` · 매출 ${prmWon(c.gRev,'KRW')}`:''}${!c.gPax&&!c.gRev?'–':''}</dd>${c.land?`<dt>랜딩 페이지</dt><dd><a href="${esc(c.land)}" target="_blank" rel="noopener">${esc(c.land)}</a></dd>`:''}${c.memo?`<dt>메모</dt><dd>${esc(c.memo)}</dd>`:''}<dt>작성</dt><dd>${esc(c.byNm||'')}</dd></dl>
    ${prmPerfHtml(c)}${CT.length?`<h4>연결된 콘텐츠</h4>${prmContList(CT)}`:''}
    ${ed?`<div class="ctacts">${del?'<button class="btn" data-pm="cdel" data-id="'+esc(c.id)+'">삭제</button>':''}<button class="btn pri" data-pm="cedit" data-id="${esc(c.id)}">고치기</button></div>`:''}<p class="msg apwarn" id="prmDm"></p></div>`);}
function prmCampForm(c){const x=c||{ck:'sale',st:'plan',fares:[{cls:'특가 운임',amt:'',cur:'KRW',ow:1}],ch:['web','app'],rts:[]};PRM.fx={ck:x.ck,st:x.st,ch:(x.ch||[]).slice(),fares:(x.fares||[]).map(f=>Object.assign({},f))};
  const fr=()=>PRM.fx.fares.map((f,i)=>`<div class="ctrow prmfr" data-i="${i}"><label class="rqfld"><span class="rqlb">운임 구분</span><input data-f="cls" maxlength="20" value="${esc(f.cls||'')}" placeholder="예: 특가 운임"></label><label class="rqfld pdsm"><span class="rqlb">금액</span><input data-f="amt" inputmode="numeric" value="${f.amt===''?'':esc(String(f.amt))}" placeholder="89,000"></label>${prmChips('cur'+i,f.cur,[['KRW','원'],['JPY','엔'],['USD','USD']])}${prmChips('ow'+i,f.ow?1:0,[[1,'편도'],[0,'왕복']])}<button type="button" class="btn sm" data-pm="frdel" data-i="${i}">빼기</button></div>`).join('');
  msgDlg(c?'캠페인 고치기':'새 캠페인',`<div class="prmform" data-keep="1"><label class="rqfld rqw"><span class="rqlb">캠페인 이름</span><input id="pmNm" maxlength="60" value="${esc(x.nm||'')}" placeholder="예: 겨울 일본 노선 특가"></label>
    <div class="pdcond"><span class="rqlb">구분</span>${prmChips('ck',x.ck,Object.entries(PRM_CK))}<span class="rqlb">상태</span>${prmChips('st',x.st,Object.entries(PRM_CST))}</div>
    <div class="ctrow"><label class="rqfld"><span class="rqlb">판매 시작</span><input id="pmS0" type="date" value="${esc(x.sd0||'')}"></label><label class="rqfld"><span class="rqlb">판매 끝</span><input id="pmS1" type="date" value="${esc(x.sd1||'')}"></label><label class="rqfld"><span class="rqlb">탑승 시작</span><input id="pmT0" type="date" value="${esc(x.td0||'')}"></label><label class="rqfld"><span class="rqlb">탑승 끝</span><input id="pmT1" type="date" value="${esc(x.td1||'')}"></label></div>
    <label class="rqfld rqw"><span class="rqlb">노선(쉼표로 구분, 비우면 전 노선)</span><input id="pmRt" value="${esc((x.rts||[]).join(', '))}" placeholder="예: ICN-NRT, ICN-KIX"></label>
    <h4>운임</h4><div id="pmFr">${fr()}</div><button type="button" class="btn sm" data-pm="fradd">운임 줄 추가</button>
    <div class="ctrow"><label class="rqfld pdsm"><span class="rqlb">할당 좌석</span><input id="pmSe" inputmode="numeric" value="${x.seats||''}"></label><label class="rqfld"><span class="rqlb">캠페인 코드(유입 경로 집계용)</span><input id="pmCd" maxlength="30" value="${esc(x.code||'')}" placeholder="예: JP_WINTER27"></label></div>
    <div class="pdcond"><span class="rqlb">판매 채널</span>${prmChips('ch',PRM.fx.ch,Object.entries(PRM_CH),1)}</div>
    <div class="ctrow"><label class="rqfld"><span class="rqlb">예산(원)</span><input id="pmBd" inputmode="numeric" value="${x.bud||''}"></label><label class="rqfld"><span class="rqlb">목표 탑승객(명)</span><input id="pmGp" inputmode="numeric" value="${x.gPax||''}"></label><label class="rqfld"><span class="rqlb">목표 매출(원)</span><input id="pmGr" inputmode="numeric" value="${x.gRev||''}"></label></div>
    <label class="rqfld rqw"><span class="rqlb">랜딩 페이지 주소</span><input id="pmLd" maxlength="300" value="${esc(x.land||'')}" placeholder="https://"></label><label class="rqfld rqw"><span class="rqlb">메모</span><textarea id="pmMm" maxlength="500" rows="2">${esc(x.memo||'')}</textarea></label>
    <div class="ctacts"><span class="msg apwarn" id="prmDm"></span><button class="btn pri" data-pm="csave" data-id="${c?esc(c.id):''}">저장</button></div></div>`);
  PRM.frDraw=()=>{const box=$('pmFr');if(box)box.innerHTML=fr();};}
const prmN=v=>{v=String(v||'').replace(/[,\s]/g,'');if(!v)return '';const n=Number(v);return Number.isFinite(n)?n:NaN;};
function prmFrRead(){document.querySelectorAll('#pmFr .prmfr').forEach(r=>{const f=PRM.fx.fares[+r.dataset.i];if(!f)return;f.cls=r.querySelector('[data-f=cls]').value.trim();f.amt=prmN(r.querySelector('[data-f=amt]').value);});}
async function prmCampSave(id){prmFrRead();const m=$('prmDm'),g=i=>($(i)||{}).value||'',n=k=>prmN(g(k));
  const d={nm:g('pmNm').trim(),ck:PRM.fx.ck,sd0:g('pmS0'),sd1:g('pmS1'),td0:g('pmT0'),td1:g('pmT1'),rts:g('pmRt').split(/[,\s]+/).map(s=>s.trim().toUpperCase()).filter(Boolean),fares:PRM.fx.fares.filter(f=>f.cls||f.amt!=='').map(f=>({cls:f.cls,amt:f.amt,cur:f.cur,ow:f.ow?1:0})),seats:n('pmSe')===''?0:n('pmSe'),ch:PRM.fx.ch,code:g('pmCd').trim(),bud:n('pmBd')===''?0:n('pmBd'),gPax:n('pmGp')===''?0:n('pmGp'),gRev:n('pmGr')===''?0:n('pmGr'),land:g('pmLd').trim(),memo:g('pmMm').trim()};
  if([d.seats,d.bud,d.gPax,d.gRev].some(v=>Number.isNaN(v))||d.fares.some(f=>Number.isNaN(f.amt)||f.amt==='')){m.textContent='금액 · 좌석 · 목표는 숫자로 입력해 주세요.';return;}
  const c=id?PRM.camp.find(x=>x.id===id):null,r=await gApi('POST','mk/save',{kind:'camp',id:id||undefined,u:c?c.u:undefined,st:PRM.fx.st,data:d});if(!r.ok){m.textContent=r.err||'저장하지 못했습니다.';return;}
  msgDlgX();noticeMsg('캠페인을 저장했습니다.');await prmLoad();prmDraw();}
/* 콘텐츠 일정 */
function prmContList(L){return `<ul class="prmlist">${L.map(c=>`<li><button type="button" class="prmitem" data-pm="cont" data-id="${esc(c.id)}"><b>${esc(c.ttl)}</b><span>${prmPill(c.st)} ${PRM_TK[c.ck]||''}${(c.ch||[]).length?` · ${c.ch.map(v=>PRM_SNS[v]).join(' · ')}`:''} · ${prmMd(c.d)}(${prmDw(c.d)})${c.tm?' '+c.tm:''}</span></button></li>`).join('')}</ul>`;}
function prmContHtml(){const td=prmTd(),L=PRM.cont.filter(c=>(!PRM.tf||c.st===PRM.tf)&&(!PRM.tk||c.ck===PRM.tk)).sort((a,b)=>(a.d+(a.tm||''))<(b.d+(b.tm||''))?-1:1),G={};L.forEach(c=>(G[c.d]=G[c.d]||[]).push(c));
  const fut=Object.keys(G).filter(d=>d>=td),past=Object.keys(G).filter(d=>d<td).reverse().slice(0,10);
  const grp=ds=>ds.map(d=>`<div class="prmday${d===td?' today':''}"><h4>${prmMd(d)} (${prmDw(d)})${d===td?' · 오늘':''}</h4>${prmContList(G[d])}</div>`).join('');
  return `<section class="fmsec"><div class="prmbar">${prmChips('tf',PRM.tf,[['','전체'],['draft','작성 중'],['req','결재 요청'],['ok','승인'],['rej','반려'],['pub','게시 완료']])}${PRM.lv>=3?'<button type="button" class="btn pri" data-pm="tnew">새 콘텐츠</button>':''}</div>
    <div class="prmbar">${prmChips('tk',PRM.tk,[['','모든 종류'],['pr','보도자료'],['sns','SNS'],['news','뉴스레터']])}</div>
    <p class="msg">작성 → 결재 요청 → 승인(관리 권한) → 게시 완료 순서로 진행합니다. 작성자는 본인 콘텐츠를 승인할 수 없습니다.</p>
    <h3>오늘 이후</h3>${fut.length?grp(fut):'<p class="msg">예정된 콘텐츠가 없습니다.</p>'}${past.length?`<h3>지난 게시(최근 10일분)</h3>${grp(past)}`:''}</section>`;}
function prmCont(id){const c=PRM.cont.find(x=>x.id===id);if(!c)return;const lv=PRM.lv,mine=c.by===PRM.me,camp=c.camp?PRM.camp.find(x=>x.id===c.camp):null,A=[];
  if(lv>=3&&(c.st==='draft'||c.st==='rej'))A.push(['tedit','고치기',''],['req','결재 요청','pri']);
  if(lv>=4&&c.st==='req'&&!mine)A.push(['rej','반려',''],['ok','승인','pri']);
  if(lv>=3&&c.st==='req'&&(mine||lv>=4))A.push(['draft','요청 취소','']);
  if(lv>=3&&c.st==='ok')A.push(['pub','게시 완료','pri']);if(lv>=4&&c.st==='ok')A.push(['draft','작성 중으로 되돌리기','']);
  if((lv>=3&&(c.st==='draft'||c.st==='rej'))||lv>=4)A.unshift(['tdel','삭제','']);
  msgDlg(c.ttl,`<div class="prmdet" data-keep="1"><p class="msg">${prmPill(c.st)} ${PRM_TK[c.ck]||''}${c.demo?' · 시연 자료':''}</p>
    <dl class="prmdl"><dt>게시 예정</dt><dd>${prmMd(c.d)}(${prmDw(c.d)})${c.tm?' '+c.tm:''} · ${c.d.slice(0,4)}년</dd>${(c.ch||[]).length?`<dt>채널</dt><dd>${c.ch.map(v=>PRM_SNS[v]).join(' · ')}</dd>`:''}${(c.lang||[]).length?`<dt>언어</dt><dd>${c.lang.map(v=>PRM_LANG[v]).join(' · ')}</dd>`:''}${camp?`<dt>캠페인</dt><dd>${esc(camp.nm)}</dd>`:''}<dt>작성</dt><dd>${esc(c.byNm||'')}</dd>${c.okBy?`<dt>${c.st==='rej'?'반려':'승인'}</dt><dd>${esc(c.okNm||'')}</dd>`:''}${c.link?`<dt>게시 주소</dt><dd><a href="${esc(c.link)}" target="_blank" rel="noopener">${esc(c.link)}</a></dd>`:''}</dl>
    ${c.rejWhy?`<p class="msg apwarn">반려 사유: ${esc(c.rejWhy)}</p>`:''}${c.body?`<div class="prmbody">${esc(c.body).replace(/\n/g,'<br>')}</div>`:''}
    ${A.some(a=>a[0]==='rej')?'<label class="rqfld rqw"><span class="rqlb">반려 사유</span><input id="pmWhy" maxlength="300"></label>':''}${A.some(a=>a[0]==='pub')?'<label class="rqfld rqw"><span class="rqlb">게시 주소(선택)</span><input id="pmLk" maxlength="300" placeholder="https://"></label>':''}
    ${A.length?`<div class="ctacts prmacts">${A.map(([k,l,cl])=>`<button class="btn ${cl}" data-pm="${k==='tedit'||k==='tdel'?k:'tst'}" data-v="${k}" data-id="${esc(c.id)}">${l}</button>`).join('')}</div>`:''}<p class="msg apwarn" id="prmDm"></p></div>`);}
function prmContForm(c){const x=c||{ck:'sns',ch:['ig'],lang:['ko'],d:prmAdd(prmTd(),3),tm:''};PRM.fx={ck:x.ck,ch:(x.ch||[]).slice(),lang:(x.lang||[]).slice(),camp:x.camp||''};const CP=PRM.camp.filter(k=>k.st!=='cancel');
  msgDlg(c?'콘텐츠 고치기':'새 콘텐츠',`<div class="prmform" data-keep="1"><label class="rqfld rqw"><span class="rqlb">제목</span><input id="pmTt" maxlength="80" value="${esc(x.ttl||'')}"></label>
    <div class="pdcond"><span class="rqlb">종류</span>${prmChips('tck',x.ck,Object.entries(PRM_TK))}<span class="rqlb">SNS 채널</span>${prmChips('tch',PRM.fx.ch,Object.entries(PRM_SNS),1)}<span class="rqlb">언어</span>${prmChips('tlg',PRM.fx.lang,Object.entries(PRM_LANG),1)}</div>
    <div class="ctrow"><label class="rqfld"><span class="rqlb">게시 예정일</span><input id="pmDd" type="date" value="${esc(x.d||'')}"></label><label class="rqfld pdsm"><span class="rqlb">시각</span><input id="pmTm" type="time" value="${esc(x.tm||'')}"></label></div>
    ${CP.length?`<div class="pdcond"><span class="rqlb">연결 캠페인</span>${prmChips('tcp',PRM.fx.camp,[['','없음']].concat(CP.slice(0,12).map(k=>[k.id,k.nm.replace(/^\(가상\)\s*/,'')])))}</div>`:''}
    <label class="rqfld rqw"><span class="rqlb">본문 · 문안</span><textarea id="pmBy" maxlength="4000" rows="6">${esc(x.body||'')}</textarea></label><label class="rqfld rqw"><span class="rqlb">메모</span><input id="pmTm2" maxlength="300" value="${esc(x.memo||'')}"></label>
    <div class="ctacts"><span class="msg apwarn" id="prmDm"></span><button class="btn pri" data-pm="tsave" data-id="${c?esc(c.id):''}">저장</button></div></div>`);}
async function prmContSave(id){const m=$('prmDm'),g=i=>($(i)||{}).value||'',d={ttl:g('pmTt').trim(),ck:PRM.fx.ck,ch:PRM.fx.ck==='sns'?PRM.fx.ch:[],lang:PRM.fx.lang,d:g('pmDd'),tm:g('pmTm'),camp:PRM.fx.camp,body:g('pmBy'),memo:g('pmTm2').trim(),link:''};
  const c=id?PRM.cont.find(x=>x.id===id):null;if(c&&c.link)d.link=c.link;const r=await gApi('POST','mk/save',{kind:'cont',id:id||undefined,u:c?c.u:undefined,data:d});if(!r.ok){m.textContent=r.err||'저장하지 못했습니다.';return;}
  msgDlgX();noticeMsg('콘텐츠를 저장했습니다. 「결재 요청」으로 승인을 받으세요.');await prmLoad();prmDraw();}
document.addEventListener('keydown',e=>{if(e.key==='Enter'){const r=e.target.closest&&e.target.closest('tr[data-pm=camp]');if(r)prmCamp(r.dataset.id);}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-pm]');if(!b||!(b.closest('#prmBody')||b.closest('.prmdet')||b.closest('.prmform')))return;const k=b.dataset.pm;
  if(k==='tab'){PRM.tab=b.dataset.v;prmDraw();return;}
  if(k==='chip'){const f=b.dataset.k,v=b.dataset.v;
    if(f==='cf'||f==='tf'||f==='tk'){PRM[f]=v;prmDraw();return;}
    const grp=b.closest('.wkchips');if(b.dataset.multi){const key={ch:'ch',tch:'ch',tlg:'lang'}[f],L=PRM.fx[key];const i=L.indexOf(v);if(i>=0)L.splice(i,1);else L.push(v);b.setAttribute('aria-pressed',String(i<0));return;}
    grp.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    if(f==='ck'||f==='st')PRM.fx[f]=v;else if(f==='tck')PRM.fx.ck=v;else if(f==='tcp')PRM.fx.camp=v;else if(/^cur\d+$/.test(f)){prmFrRead();PRM.fx.fares[+f.slice(3)].cur=v;}else if(/^ow\d+$/.test(f)){prmFrRead();PRM.fx.fares[+f.slice(2)].ow=+v;}return;}
  if(k==='camp'){prmCamp(b.dataset.id);return;}if(k==='cont'){prmCont(b.dataset.id);return;}
  if(k==='cnew'){prmCampForm(null);return;}if(k==='cedit'){prmCampForm(PRM.camp.find(x=>x.id===b.dataset.id));return;}
  if(k==='fradd'){prmFrRead();if(PRM.fx.fares.length>=10)return;PRM.fx.fares.push({cls:'',amt:'',cur:'KRW',ow:1});PRM.frDraw();return;}
  if(k==='frdel'){prmFrRead();PRM.fx.fares.splice(+b.dataset.i,1);PRM.frDraw();return;}
  if(k==='csave'){if(PRM.busy)return;PRM.busy=1;b.disabled=true;try{await prmCampSave(b.dataset.id);}finally{PRM.busy=0;b.disabled=false;}return;}
  if(k==='tnew'){prmContForm(null);return;}if(k==='tedit'){prmContForm(PRM.cont.find(x=>x.id===b.dataset.id));return;}
  if(k==='tsave'){if(PRM.busy)return;PRM.busy=1;b.disabled=true;try{await prmContSave(b.dataset.id);}finally{PRM.busy=0;b.disabled=false;}return;}
  if(k==='cdel'||k==='tdel'){if(!confirm('삭제하시겠습니까? 되돌릴 수 없습니다.'))return;const r=await gApi('POST','mk/del',{id:b.dataset.id});if(!r.ok){const m=$('prmDm');if(m)m.textContent=r.err||'삭제하지 못했습니다.';return;}msgDlgX();noticeMsg('삭제했습니다.');await prmLoad();prmDraw();return;}
  if(k==='tst'){const v=b.dataset.v,bd={id:b.dataset.id,st:v};if(v==='rej')bd.why=($('pmWhy')||{}).value||'';if(v==='pub')bd.link=(($('pmLk')||{}).value||'').trim();b.disabled=true;const r=await gApi('POST','mk/st',bd);b.disabled=false;if(!r.ok){const m=$('prmDm');if(m)m.textContent=r.err||'처리하지 못했습니다.';return;}
    msgDlgX();noticeMsg({req:'결재를 요청했습니다.',ok:'승인했습니다.',rej:'반려했습니다.',pub:'게시 완료로 바꿨습니다.',draft:'작성 중으로 되돌렸습니다.'}[v]||'처리했습니다.');await prmLoad();prmDraw();return;}
});
window.__prm={PRM,prmOpen,prmPerf,prmLoad};
