/* ── 지점 현황: 출도착(계획 STD/STA · 예상 ETD/ETA · 실제 ATD/ATA) · 지연 코드(IATA AHM730) · DSR(일일 판매 보고) · 비정상 보고 ──
   기록은 모두 팀 공유 대상(PLN: sop 지연 코드 · dsr 판매 보고 · irr 비정상 보고 · stc 지점 설정) */
const ST={dc:null,px:null,irr:null,set:false,rows:[]};
const STIRR=['지연','결항','회항','기재 변경','수하물 사고','승객(부상 · 질병 · 소란)','탑승 거절 · 초과 예약','안전 · 보안','시설 · 장비','기타'];
const DSR0=[{id:'tk',nm:'항공권'},{id:'bg',nm:'수하물(초과 · 추가)'},{id:'an',nm:'기타 부가수익'}];
const DLYM={};DLY.forEach(x=>DLYM[x[0]]=x);
const stRec=(c,k)=>{plnInit();const r=DB[c][k];return r&&!r.del?r:null;};
function stPut(c,k,o){plnInit();srvNeed(c,k);const r=Object.assign({},DB[c][k]||{},o,{u:Date.now()});if(DB.ui.me)r.by=DB.ui.me;delete r.del;DB[c][k]=r;dirty();return r;}
function stDel(c,k){plnInit();srvNeed(c,k);if(!DB[c][k])return;DB[c][k]={del:1,u:Date.now(),by:DB.ui.me||undefined};dirty();}
function dsrItems(){const r=stRec('stc','dsr');return r&&Array.isArray(r.v)&&r.v.length?r.v:DSR0;}
function stCur(st){const r=stRec('stc','cur|'+st);if(r&&r.v)return r.v;if(isKR(st))return 'KRW';let c='';try{c=mkGeo(st).cty;}catch(e){}return {JP:'JPY',CN:'CNY',TW:'TWD',HK:'HKD',MO:'MOP',TH:'THB',VN:'VND',PH:'PHP',SG:'SGD',MY:'MYR',ID:'IDR',US:'USD',GU:'USD',MP:'USD',AU:'AUD',MN:'MNT',KZ:'KZT',UZ:'UZS',CZ:'CZK',DE:'EUR',FR:'EUR',IT:'EUR',ES:'EUR',GB:'GBP'}[c]||'USD';}
const dcTxt=c=>{const x=DLYM[c];return x?`${x[0]} ${x[1]} ${x[4]}`:c;};
const dcSel=(v)=>`<option value="">— 선택 —</option>`+Object.keys(DLYG).map(g=>{const xs=DLY.filter(x=>x[2]===g);return xs.length?`<optgroup label="${esc(DLYG[g][SDL.lang==='en'?1:0])}">${xs.map(x=>`<option value="${x[0]}"${x[0]===v?' selected':''}>${x[0]} ${x[1]} · ${esc(SDL.lang==='en'?x[3]:x[4])}</option>`).join('')}</optgroup>`:'';}).join('');
/* 한 편의 계획 · 예상 · 실제(출발 또는 도착 쪽) */
function stTimes(l,k){const o=opxPick(l,typeof LV!=='undefined'?LV.recs[l.id]:null),pl=k==='D'?l.dep:l.arr;
  const es=o?(k==='D'?o.etd:o.eta):null,ac=o?(k==='D'?o.atd:o.ata):null,cur=ac!=null?ac:es!=null?es:null,df=cur!=null?Math.round(cur-pl):null;
  let st=o?o.st||'':'';if(o&&st!=='CNL'&&st!=='DIV'){if(k==='D')st=st==='ARR'||st==='DEP'||o.atd!=null?'DEP':(o.stD||'');else st=st==='DEP'?'AIR':st;}
  const aa=o?(k==='D'?o.acD:o.acA):0,q=o?(k==='D'?o.qD:o.qA)||0:0;return {o,pl,es,ac,df,st,aa,q};}
const QMK=' <small class="stw" title="실시간 자료의 시각이 계획 날짜와 맞는지 확인이 필요합니다. 정시율 · 지연 코드 대상에서 제외했습니다. 지연 코드 창에서 실제 출발 시각을 직접 넣으면 그 값으로 계산합니다.">날짜 확인</small>';
const STSN={CNL:'결항',DIV:'회항',DEP:'출발',ARR:'도착',AIR:'운항 중',DLY:'지연',GCL:'탑승 마감'};
const STF=['siFn','siTy','siTm','siSt','siCt','siAc','stDc0','stDm0','stDc1','stDm1','stDc2','stDm2','stDr','stAtd','stPsc'];
/* 3.171.0 적는 중에 다시 그려도(휴대폰 자판이 열려 화면 크기가 바뀔 때 · 실시간 자료가 들어올 때) 입력 줄에 적던 값을 지킴 */
function renderStn(){const k=ST.px||ST.dc,bx=document.querySelector('#stTbl .stdcbox'),V=k&&bx&&bx.dataset.k===k?[...bx.querySelectorAll('input,select')].map(e=>[e.id,e.value]):null,ae=V&&document.activeElement&&document.activeElement.id;
  renderStn0();const nb=document.querySelector('#stTbl .stdcbox');if(nb&&k)nb.dataset.k=k;if(nb&&V){V.forEach(([i,v])=>{const e=$(i);if(e&&e.value!==v)e.value=v;});if(ae&&$(ae)&&nb.contains($(ae)))$(ae).focus();}}
function renderStn0(){if($('pStn').hidden)return;const snap={};STF.forEach(id=>{const n=$(id);if(n)snap[id]=n.value;});const fo=document.activeElement&&document.activeElement.id;
  stnDraw();STF.forEach(id=>{const n=$(id);if(n&&snap[id]!=null)n.value=snap[id];});if(fo&&STF.includes(fo)&&$(fo))try{$(fo).focus();}catch(e){}
  try{wxStnBox($('stSel').value);if(ST.dc){const r=(ST.rows||[]).find(x=>x.l.id===ST.dc);if(r)wxDcFill(r.l);}}catch(e){console.error(e);}}
function stnDraw(){const st=$('stSel').value,C=DB.cfg.cnt;if(!DB.stn[st])return;
  const ev=[],byT={};legs.forEach(l=>{if(l.tail&&l.tail!=='TRAY')(byT[l.tail]=byT[l.tail]||[]).push(l);if(l.from===st&&inWin(l))ev.push({t:l.dep,k:'D',l});if(l.to===st&&l.arr>=ws&&l.arr<we)ev.push({t:l.arr,k:'A',l});});
  ev.sort((a,b)=>a.t-b.t);ev.forEach(e=>{const o=sOff(st,e.t);e.d=dstr(Math.floor((e.t+o)/1440));e.lt=hm(e.t,o);e.h=Math.floor(((((e.t+o)%1440)+1440)%1440)/60);});
  const days=[...new Set(ev.map(e=>e.d))],cur=$('stDay').value;$('stDay').innerHTML=days.map(d=>`<option value="${d}">${d} ${DOWK[isoDow(dnum(d))]}</option>`).join('');if(days.indexOf(cur)>=0)$('stDay').value=cur;else if(days.indexOf(today())>=0)$('stDay').value=today();
  const day=$('stDay').value,list=ev.filter(e=>e.d===day),dp=new Array(24).fill(0),ap=new Array(24).fill(0);let nd=0,na=0,pd=0,pa=0,smp=0;
  const clock=t=>{const s=hm(t,sOff(st,t));return s.slice(0,2)+':'+s.slice(2);};
  const K={dep:0,d15:0,dsum:0,dn:0,cnl:0,div:0,need:0,live:0};ST.rows=[];ST.byT=byT;ST.st=st;
  const rows=list.map(e=>{const l=e.l,r=salesRec(l),b=r&&r.b!=null?r.b:null,t=l.tail&&tailById(l.tail);if(r&&r.smp)smp=1;if(e.k==='D'){nd++;pd+=b||0;dp[e.h]+=b||0;}else{na++;pa+=b||0;ap[e.h]+=b||0;}
    let cn='–';const ls=(byT[l.tail]||[]).sort((a,b)=>a.dep-b.dep),i=ls.indexOf(l);
    if(e.k==='A'&&i>=0&&ls[i+1]&&ls[i+1].from===st)cn=`${ls[i+1].fn} ${clock(ls[i+1].dep)} 출발 · 계획 지상 ${dur(ls[i+1].dep-l.arr)}`;
    if(e.k==='D'&&i>0&&ls[i-1].to===st)cn=`${ls[i-1].fn} ${clock(ls[i-1].arr)} 도착 · 계획 지상 ${dur(l.dep-ls[i-1].arr)}`;
    const dom=isDom(l),ct=e.k==='D'?`${clock(l.dep-(dom?C.do:C.io))} ~ ${clock(l.dep-(dom?C.dc:C.ic))}`:'–',T=stTimes(l,e.k),cnl=l.cnl||T.st==='CNL';
    if(T.o&&!T.o.hist)K.live++;
    const sop=e.k==='D'?sopOf(l):null,dcs=sop&&sop.dc?sop.dc.filter(x=>x[0]):[];
    if(e.k==='D'){if(cnl)K.cnl++;else if(T.st==='DIV')K.div++;else if(T.df!=null&&!T.q&&(T.ac!=null||T.st==='DEP')){K.dep++;if(T.df<otpMin())K.d15++;if(T.df>0){K.dsum+=T.df;K.dn++;}}
      if(!cnl&&T.df!=null&&!T.q&&T.df>=dcMin()&&!dcs.length&&(T.ac!=null||T.st==='DEP'))K.need++;}
    ST.rows.push({e,l,T,dcs,sop,cnl,b,t,ct});
    const ch=T.df!=null&&T.df!==0,sPl=`${ch||cnl?'<s>':''}${clock(T.pl)}${ch||cnl?'</s>':''}`,dl0=l.dep-l.dep0;
    const dTxt=cnl?'<b class="neg">결항</b>':T.df==null?'–':T.df>=1?`<b class="${T.df>=otpMin()?'neg':'stw'}">+${T.df}분 지연</b>`:T.df<=-1?`<span class="okc">${-T.df}분 조착</span>`:'<span class="okc">정시</span>';
    const dcCell=e.k!=='D'?'<td class="c">–</td>':`<td class="l nw">${dcs.length?dcs.map(x=>`<span class="stdc" title="${esc(dcTxt(x[0]))}">${esc(x[0])}${x[1]?' '+x[1]+'분':''}</span>`).join(' '):(!cnl&&T.df!=null&&!T.q&&T.df>=dcMin()&&(T.ac!=null||T.st==='DEP')?'<span class="stneed">미입력</span> ':'')}<button class="btn sm" data-stdc="${esc(l.id)}">${dcs.length?'수정':'코드'}</button></td>`;
    let h=`<tr class="${cnl?'stcnl':''}${ST.dc===l.id?' on':''}"><td class="c"><span class="tag ${e.k==='D'?'w':''}" style="${e.k==='A'?'background:#e3f0f7;color:var(--accent)':''}">${e.k==='D'?'출발':'도착'}</span></td><td class="c mono"><b>${l.fn}</b></td><td class="c mono">${e.k==='D'?l.to:l.from} ${esc(DB.stn[e.k==='D'?l.to:l.from].n)}</td>`+
      `<td class="c mono" title="${e.k==='D'?'STD 계획 출발':'STA 계획 도착'}${dl0?` · 바차트에서 ${dl0>0?'+':''}${dl0}분 옮김`:''}">${sPl}</td><td class="c mono">${T.es!=null?clock(T.es):'–'}</td><td class="c mono">${T.ac!=null?`<b${T.aa?' title="공항 발표 시각(출발 · 도착 처리 시각). 인천공항 · 한국공항공사 자료에는 실제 이착륙 시각이 따로 없습니다."':''}>${clock(T.ac)}</b>${T.q?QMK:''}`:'–'}</td><td class="c nw">${dTxt}</td><td class="c">${T.st?`<span class="lvst s${T.st}">${STSN[T.st]||T.st}</span>`:T.o?'<span class="lvst sN">예정</span>':'<small class="msg">자료 없음</small>'}</td>${dcCell}`+
      `<td class="c mono">${T.o&&T.o.reg&&t&&T.o.reg.replace(/^HL/,'')!==t.id.replace(/^HL/,'')?`<s>${esc(t.id)}</s> <b>${esc(T.o.reg)}</b>`:t?esc(t.id):'미배정'}</td><td class="c">${t?TYPES[t.type].code:'–'}</td><td>${seatsOf(l)}</td><td class="c nw stpx">${stPaxCell({l},e.k)}${stPxBtn(l)}</td><td class="c">${cn}</td><td class="c mono">${ct}</td><td class="l">${(()=>{const g=grpSum(l);return g.n?`<span class="${g.nn?'st-nn':'st-ok'}" title="예약 입력 → 블록 · 인센티브 대장에 등록한 단체">단체 ${g.tot}석${g.nn?' · 노네임 '+g.nn:' · OK'}</span> `:'';})()}${l.memo?`<span title="바차트에서 이 편을 눌러 「선택 상세」에 적은 메모">${esc(l.memo)}</span>`:''}</td></tr>`;
    if(ST.dc===l.id)h+=stDcEditor(l,T,sop);
    if(ST.px===l.id)h+=stPxEditor(l,16);
    return h;});
  const vw=u().stv||'pair';document.querySelectorAll('#stView button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===vw)));
  if(vw==='pair'){$('stTbl').innerHTML=stPairHtml(st,clock);}else $('stTbl').innerHTML='<tr><th>구분</th><th>편명</th><th>상대 공항</th><th>계획<br><small>STD · STA</small></th><th>예상<br><small>ETD · ETA</small></th><th>실제<br><small>ATD · ATA</small></th><th>지연 · 조착</th><th>상태</th><th>지연 코드<br><small>IATA AHM730</small></th><th>기재</th><th>기종</th><th>좌석</th><th>승객<br><small>출발 예약 → 탑승 · 노쇼 / 도착 탑승</small></th><th>연결편 · 지상시간</th><th>카운터 오픈 ~ 마감</th><th>단체 · 메모</th></tr>'+(rows.join('')||'<tr><td colspan="16" class="c">이 날짜에 이 지점을 출발 · 도착하는 편이 없습니다.</td></tr>');
  const mx=Math.max(1,...dp,...ap);
  $('stChart').innerHTML=`<div class="stc" role="img" aria-label="시간대별 출발·도착 승객">${dp.map((v,h)=>`<div class="hc"><small>${v||''}</small><div class="hb"><i class="d" style="height:${Math.round(v/mx*62)}px" title="${pad(h)}시 출발 ${v}명"></i><i class="a" style="height:${Math.round(ap[h]/mx*62)}px" title="${pad(h)}시 도착 ${ap[h]}명"></i></div><span>${pad(h)}</span></div>`).join('')}</div>`;
  $('stSum').textContent=`출발 ${nd}편 · ${pd.toLocaleString()}명 / 도착 ${na}편 · ${pa.toLocaleString()}명${smp?' (예시값 포함)':''} — 진한 막대 출발, 연한 막대 도착`;
  // 승객 합계(결항 제외)
  const PX={b:0,bc:0,bi:0,nd:0,nf:0,f:0,fc:0,fi:0,fb:0,ns:0,gs:0,ab:0,ac:0,ai:0,an:0};
  ST.rows.forEach(r=>{if(r.cnl)return;const o=stPax(r.l);if(!o)return;
    if(r.e.k==='D'){PX.nd++;if(o.b!=null){PX.b+=o.b;PX.bc+=o.bc||0;PX.bi+=o.bi||0;}if(o.f!=null&&o.b!=null){PX.nf++;PX.f+=o.f;PX.fc+=o.fc||0;PX.fi+=o.fi||0;PX.fb+=o.b;PX.ns+=o.ns;PX.gs+=o.gs;}}
    else{const fl=o.f!=null;const t=fl?o.f:o.b;if(t==null)return;PX.an++;PX.ab+=t;PX.ac+=(fl?o.fc:o.bc)||0;PX.ai+=(fl?o.fi:o.bi)||0;}});
  ST.pxs=PX;
  // 요약 카드
  const D=stRec('dsr',st+'|'+day),its=dsrItems(),cu=(D&&D.cur)||stCur(st);let dAmt=0;its.forEach(x=>{const v=D&&D.v&&D.v[x.id];if(v&&v[1])dAmt+=+v[1]||0;});
  const IR=stIrrList(st,day),lvOn=typeof lvMode==='function'&&lvMode();
  $('stKpi').innerHTML=[['출발 · 도착',`${nd} · ${na}편`,''],['출발 승객(예약)',num(PX.b)+'명',stAci(PX.b-PX.bc,PX.bc,PX.bi)],['출발 탑승 · 노쇼',PX.nf?`${num(PX.f)} · ${num(PX.ns)}명`:'–',PX.nf?`노쇼율 ${(PX.fb?PX.ns/PX.fb*100:0).toFixed(1)}% · 고쇼 ${num(PX.gs)}명 · 입력 ${PX.nf}/${PX.nd}편`:'출발 후 「인원」에서 탑승 입력'],['도착 승객',num(PX.ab)+'명',stAci(PX.ab-PX.ac,PX.ac,PX.ai)],[`출발 정시율(${otL()})`,K.dep?Math.round(K.d15/K.dep*100)+'%':'–',K.dep?`출발한 ${K.dep}편 중 ${K.d15}편이 지연 ${otpMin()}분 미만`:lvOn?'아직 출발한 편이 없습니다':'실시간 자료를 켜면 계산됩니다'],['평균 지연',K.dn?Math.round(K.dsum/K.dn)+'분':'–',K.dn?`지연 ${K.dn}편 기준`:''],['결항 · 회항',`${K.cnl} · ${K.div}`,''],['지연 코드 미입력',String(K.need),K.need?dcMin()+'분 이상 지연 편':'',K.need?'b':''],['DSR 합계',dAmt?num(dAmt)+' '+cu:'–',D?'입력됨':'미입력'],['비정상 보고',IR.length+'건',IR.filter(x=>x.stt!=='완료').length?'진행 중 '+IR.filter(x=>x.stt!=='완료').length+'건':'']].map(x=>`<div class="kpi${x[3]?' s-'+x[3]:''}"><span>${x[0]}</span><b>${x[1]}</b><small>${x[2]}</small></div>`).join('');
  $('stLive').innerHTML=lvOn?`실시간 자료: ${LV.upd?hTime(LV.upd).slice(5)+' 받음':'아직 받지 않음'} · 연결된 편 ${K.live} / ${list.length} <button class="btn sm" id="stLvRf">즉시 갱신</button>`:'실시간 운항 정보가 꺼져 있습니다. 예상 · 실제 시각을 보려면 「운항 → 실시간 운항」에서 켜세요.';
  const rf=$('stLvRf');if(rf)rf.onclick=async()=>{rf.disabled=true;try{await lvRefresh(true);}catch(e){}renderStn();};
  stDsrRender(st,day);stIrrRender(st,day);}
/* 승객 — 예약(성인 · 소아 · 유아) · 탑승 · 노쇼 · 고쇼. 예약 입력과 같은 자료(DB.sales: b · pc · pi · fl · fc · fi · gsh)
   예약 b = 성인 + 소아(좌석 승객), 유아는 좌석 없이 별도. 탑승 fl = 성인 + 소아. 노쇼 = 예약 − (탑승 − 고쇼) */
function stPax(l){const r=l.kind==='F'?null:salesRec(l);if(!r)return null;const n=v=>v==null||v===''?null:+v;
  const o={smp:!!r.smp,b:n(r.b),bc:n(r.pc),bi:n(r.pi),f:n(r.fl),fc:n(r.fc),fi:n(r.fi),gs:n(r.gsh)};
  o.ba=o.b!=null?Math.max(0,o.b-(o.bc||0)):null;o.fa=o.f!=null?Math.max(0,o.f-(o.fc||0)):null;
  if(o.f!=null&&o.b!=null){const g=o.gs!=null?o.gs:Math.max(0,o.f-o.b);o.gx=o.gs==null&&g>0;o.gs=g;o.ns=Math.max(0,o.b-o.f+g);}
  return o;}
const stAci=(a,c,i)=>`성인 ${a==null?'–':num(a)} · 소아 ${c==null?'–':num(c)} · 유아 ${i==null?'–':num(i)}`;
/* 표 칸: k='A' 도착(탑승 기준, 없으면 예약) · k='D' 출발(예약 → 탑승 · 노쇼) */
function stPaxCell(x,k){const o=stPax(x.l);if(!o||(o.b==null&&o.f==null))return `<span class="msg">–</span>`;
  if(k==='A'){const fl=o.f!=null;return `<b>${num(fl?o.f:o.b)}</b><small class="msg"> ${fl?'탑승':'예약'}</small>${(fl?o.fi:o.bi)?` <small>+유아 ${num(fl?o.fi:o.bi)}</small>`:''}<br><small class="msg">${fl?stAci(o.fa,o.fc,o.fi):stAci(o.ba,o.bc,o.bi)}</small>`;}
  return `<b>${o.b==null?'–':num(o.b)}</b>${o.bi?` <small>+유아 ${num(o.bi)}</small>`:''}${o.f!=null?` → <b>${num(o.f)}</b>${o.ns!=null?` <span class="${o.ns?'stw':'okc'}">노쇼 ${num(o.ns)}</span>`:''}${o.gs?` <small>고쇼 ${num(o.gs)}${o.gx?'(추정)':''}</small>`:''}`:''}<br><small class="msg">${stAci(o.ba,o.bc,o.bi)}</small>`;}
function stPxBtn(l){return ` <button class="btn sm" data-stpx="${esc(l.id)}" title="성인 · 소아 · 유아 예약과 탑승, 고쇼 입력">인원</button>`;}
function stPxEditor(l,N){const o=stPax(l)||{},ed=canEdit(l.from,l.to)&&recCan('bkg'),e0=enteredRec(l)||{},real=k=>e0[k]!=null;
  const v=(k,val)=>val==null?'':val,inp=(id,lab,val,ph)=>`<label class="fld fnum"><span>${lab}</span><input type="number" min="0" id="${id}" value="${v(id,val)}" placeholder="${ph==null?'':ph}" ${ed?'':'disabled'}></label>`;
  const sm=o.smp&&!real('b');
  return `<tr class="stdcrow"><td colspan="${N}"><div class="stdcbox"><div class="fields"><b class="stpxh">예약</b>${inp('stPba','성인',sm?null:o.ba,sm?o.ba:'')}${inp('stPbc','소아',sm?null:o.bc,sm?o.bc:'')}${inp('stPbi','유아',sm?null:o.bi,sm?o.bi:'')}
    <b class="stpxh">탑승</b>${inp('stPfa','성인',sm||!real('fl')?null:o.fa,o.fa)}${inp('stPfc','소아',sm||!real('fl')?null:o.fc,o.fc)}${inp('stPfi','유아',sm||!real('fl')?null:o.fi,o.fi)}${inp('stPgs','고쇼',real('gsh')?o.gs:null,'')}${l.from===ST.st?`<b class="stpxh">수속</b>${inp('stPsc','셀프 체크인',(opxRec(l.id)||{}).sc,'')}`:''}</div>
    <div class="fields"><button class="btn pri sm" id="stPxS" ${ed?'':'disabled'}>저장</button><button class="btn sm" id="stPxX" ${ed&&(real('fl')||real('pc')||real('pi')||real('gsh')||(opxRec(l.id)||{}).sc!=null)?'':'disabled'}>입력 삭제</button><button class="btn sm" id="stPxC">닫기</button><span class="msg" id="stPxM">예약 = 성인 + 소아(좌석 승객), 유아는 좌석 없이 따로 집계합니다. 탑승은 출발 후 실제 탑승 인원, 고쇼는 예약 없이 공항에서 탑승한 인원입니다. 노쇼 = 예약 − (탑승 − 고쇼). 저장하면 「예약 입력」의 예약 · 탑승 실적 · 소아 · 유아 · 고쇼 항목에도 같은 값이 들어가 노쇼 · 초과 예약 분석에 쓰입니다.${l.from===ST.st?' 셀프 체크인은 온라인 · 키오스크로 수속한 인원으로, 「지점 성과」의 셀프 체크인 비율에 쓰입니다.':''}${sm?' 흐린 숫자는 예시값입니다.':''}</span></div></div></td></tr>`;}
function stPxSave(id){const r=ST.rows.find(x=>x.l.id===id);if(!r)return;const l=r.l,g=k=>{const t=$(k).value.trim();return t===''?null:Math.max(0,Math.round(+t||0));};
  const ba=g('stPba'),bc=g('stPbc'),bi=g('stPbi'),fa=g('stPfa'),fc=g('stPfc'),fi=g('stPfi'),gs=g('stPgs'),P={};
  if(ba!=null||bc!=null){P.b=(ba||0)+(bc||0);P.pc=bc||0;}if(bi!=null)P.pi=bi;
  if(fa!=null||fc!=null){P.fl=(fa||0)+(fc||0);P.fc=fc||0;}if(fi!=null)P.fi=fi;if(gs!=null)P.gsh=gs;
  const sci=$('stPsc'),sc=sci?g('stPsc'):null;
  if(!Object.keys(P).length&&sc==null){noticeMsg('입력한 인원이 없습니다.',1);return;}
  if(sc!=null)opxPut(l.id,{sc});
  const t=today(),snap=l.date<t?l.date:t;if(Object.keys(P).length)setBooked(l,P,snap);dirty();ST.px=null;renderStn();noticeMsg(`${l.fn} 인원을 저장했습니다.`);}
function stPxClear(id){const r=ST.rows.find(x=>x.l.id===id);if(!r)return;const t=today(),snap=r.l.date<t?r.l.date:t;setBooked(r.l,{fl:null,fc:null,fi:null,gsh:null,pc:null,pi:null},snap);if((opxRec(id)||{}).sc!=null)opxPut(id,{sc:null});dirty();ST.px=null;renderStn();noticeMsg(`${r.l.fn} 인원 입력을 삭제했습니다(예약 합계는 유지).`);}
/* 지연 코드 입력 줄 */
function stDcEditor(l,T,sop){const dc=(sop&&sop.dc)||[],dl=T.df!=null&&T.df>0?T.df:0,ed=canEdit(l.from,l.to);
  const row=(i)=>{const x=dc[i]||['',''];return `<label class="fld"><span>${i?'부 원인':'주 원인'}</span><select id="stDc${i}" ${ed?'':'disabled'}>${dcSel(x[0])}</select></label><label class="fld fnum"><span>분</span><input type="number" id="stDm${i}" min="0" value="${x[1]||(i===0&&!dc.length&&dl?dl:'')}" ${ed?'':'disabled'}></label>`;};
  const lvo=T.o&&!T.o.hist&&T.o.atd!=null,xr=opxRec(l.id),av=T.ac!=null?(()=>{const s=hm(T.ac,sOff(l.from,T.ac));return s.slice(0,2)+':'+s.slice(2);})():'';
  return `<tr class="stdcrow"><td colspan="16"><div class="stdcbox"><div class="fields"><label class="fld"><span>실제 출발(현지)</span><input type="time" id="stAtd" value="${av}" data-v0="${av}" ${ed?'':'disabled'} title="${T.o&&T.o.md?'직접 입력한 시각입니다. 비우고 저장하면 실시간 · 자동 기록 값으로 돌아갑니다':lvo?'실시간 자료에서 받은 시각입니다. 수정해 저장하면 직접 입력한 값이 먼저 쓰입니다':'실시간 자료가 없을 때 직접 입력하는 실제 출발 시각'}"></label>${row(0)}${row(1)}${row(2)}<label class="fld fgrow"><span>비고(원인 설명)</span><input type="text" id="stDr" value="${esc((sop&&sop.rm)||'')}" placeholder="예: 앞 편 ICN 출발 지연, 수하물 하역 지연" ${ed?'':'disabled'}></label></div>
    <div class="fields"><button class="btn pri sm" id="stDcS" ${ed?'':'disabled'}>저장</button><button class="btn sm" id="stDcX" ${ed&&dc.length?'':'disabled'}>삭제</button><button class="btn sm" id="stDcC">닫기</button><span id="stDcWx"></span><span class="msg" id="stDcM">${dl?`지연 ${dl}분 — 코드의 분 합계가 지연 분과 같도록 나눠 적습니다. `:''}주 원인 = 가장 많은 분을 차지한 원인. 실제 출발 시각은 실시간 자료가 오면 자동으로 입력되고, 없거나 틀리면 여기에 직접 입력합니다. 직접 입력한 값이 실시간 값보다 우선 적용되며(지점 현황 · 지점 보고 · 지점 성과 모두), 비우고 저장하면 자동 값으로 돌아갑니다. 코드 뜻은 항공 커리어 노트 「IATA 지연 코드 일람(AHM730)」 기준이며, 회사 규정이 있으면 그것을 따릅니다.${sop&&sop.by?` · 마지막 입력 ${esc(sop.by)}`:''}</span></div></div></td></tr>`;}
function stDcWire(){const t=$('stTbl');t.addEventListener('click',e=>{const p=e.target.closest('[data-stpx]');if(p){ST.px=ST.px===p.dataset.stpx?null:p.dataset.stpx;ST.dc=null;renderStn();return;}
  if(e.target.id==='stPxC'){ST.px=null;renderStn();return;}if(e.target.id==='stPxS'){stPxSave(ST.px);return;}if(e.target.id==='stPxX'){stPxClear(ST.px);return;}
  const b=e.target.closest('[data-stdc]');if(b){ST.dc=ST.dc===b.dataset.stdc?null:b.dataset.stdc;ST.dtok=['sop','opx'].map(k=>recTok(k,ST.dc));ST.px=null;renderStn();return;}
  if(e.target.id==='stDcC'){ST.dc=null;renderStn();return;}
  if(e.target.id==='stDcX'){stDel('sop',ST.dc);ST.dc=null;renderStn();return;}
  if(e.target.id==='stDcS'){if(['sop','opx'].some((k,i)=>recStale(k,ST.dc,(ST.dtok||[])[i]))){noticeMsg(recStaleT(),1);return;}const ai=$('stAtd');if(ai&&!ai.disabled){const r0=ST.rows.find(x=>x.l.id===ST.dc),xr=opxRec(ST.dc);
      if(ai.value===(ai.dataset.v0||'')){}else if(ai.value&&r0){const l=r0.l,off=sOff(l.from,l.dep),hh=+ai.value.slice(0,2),mm=+ai.value.slice(3,5);let t=Math.floor((l.dep+off)/1440)*1440+hh*60+mm-off;while(t-l.dep>720)t-=1440;while(l.dep-t>720)t+=1440;if(!xr||xr.atd!==t){opxPut(ST.dc,{atd:t,md:1});dirty();}}
      else if(!ai.value&&xr&&xr.atd!=null){opxPut(ST.dc,{atd:null,md:null});dirty();}}
    const dc=[0,1,2].map(i=>[$('stDc'+i).value,Math.max(0,Math.round(+$('stDm'+i).value||0))]).filter(x=>x[0]);const rm=$('stDr').value.trim();
    if(!dc.length&&!rm){stDel('sop',ST.dc);}else stPut('sop',ST.dc,{dc,rm});const r=ST.rows.find(x=>x.l.id===ST.dc),sum=dc.reduce((s,x)=>s+x[1],0);ST.dc=null;renderStn();
    if(r&&r.T.df>0&&sum&&sum!==r.T.df)noticeMsg(`저장했습니다. 코드 분 합계 ${sum}분 ≠ 지연 ${r.T.df}분 — 필요하면 다시 나눠 주세요.`,1);else noticeMsg('지연 코드를 저장했습니다.');}});}
/* DSR — 일일 판매 보고 */
function stDsrRender(st,day){const el=$('stDsr');if(!el)return;const its=dsrItems(),D=stRec('dsr',st+'|'+day)||{},V=D.v||{},cu=D.cur||stCur(st),ed=canEdit(st,st),mo=day.slice(0,7);
  const mt={};plnInit();for(const k in DB.dsr){const r=DB.dsr[k];if(r.del)continue;const [s,d]=k.split('|');if(s!==st||d.slice(0,7)!==mo||d>day||(r.cur||stCur(st))!==cu)continue;for(const id in r.v||{}){const v=r.v[id];mt[id]=mt[id]||[0,0];mt[id][0]+=+v[0]||0;mt[id][1]+=+v[1]||0;}}
  let tc=0,ta=0,mc=0,ma=0;const row=x=>{const v=V[x.id]||['',''],m=mt[x.id]||[0,0];tc+=+v[0]||0;ta+=+v[1]||0;mc+=m[0];ma+=m[1];return `<tr><td class="l">${esc(x.nm)}</td><td><input type="number" min="0" class="stin" data-ds="${esc(x.id)}" data-i="0" value="${v[0]===''||v[0]==null?'':v[0]}" ${ed?'':'disabled'}></td><td><input type="number" min="0" step="any" class="stin wide" data-ds="${esc(x.id)}" data-i="1" value="${v[1]===''||v[1]==null?'':v[1]}" ${ed?'':'disabled'}></td><td>${m[0]?num(m[0]):'–'}</td><td>${m[1]?num(m[1]):'–'}</td></tr>`;};
  const body=its.map(row).join('');
  el.innerHTML=`<h3>DSR — 일일 판매 보고 <small>${esc(st)} · ${day} · 지점에서 판매한 항공권 · 수하물 · 부가수익을 날짜별로 기록 · 팀에 공유됩니다</small><span class="mkfill"></span><label class="fld fin"><span>통화</span><select id="stCur" ${ed?'':'disabled'}>${['KRW','JPY','USD','EUR','CNY','TWD','HKD','THB','VND','PHP','SGD','AUD','CZK','MNT'].concat([cu]).filter((v,i,a)=>a.indexOf(v)===i).map(c=>`<option${c===cu?' selected':''}>${c}</option>`).join('')}</select></label><button class="btn sm" id="stDsrSet">${ST.set?'항목 설정 닫기':'항목 설정'}</button></h3>
  ${ST.set?stDsrSetHtml(its):''}
  <div class="tscroll"><table class="slt stdsr"><tr><th>항목</th><th>건수</th><th>금액(${esc(cu)})</th><th>이번 달 누계 건수</th><th>이번 달 누계 금액</th></tr>${body}<tr class="tot"><td class="l"><b>합계</b></td><td>${tc?num(tc):'–'}</td><td><b>${ta?num(ta):'–'}</b></td><td>${mc?num(mc):'–'}</td><td><b>${ma?num(ma):'–'}</b></td></tr></table></div>
  <div class="fields"><label class="fld fgrow"><span>비고</span><input type="text" id="stDsrRm" value="${esc(D.rm||'')}" placeholder="예: 카드 단말기 오류로 현금 결제 3건, 환불 1건 포함" ${ed?'':'disabled'}></label><span class="msg" id="stDsrM">${D.u?`저장됨 · ${hTime(D.u).slice(5)}${D.by?' · '+esc(D.by):''}`:'숫자를 입력하면 바로 저장됩니다.'} 누계는 이번 달 1일부터 이 날짜까지(같은 통화).</span></div>`;}
function stDsrSetHtml(its){return `<div class="stset"><p class="msg">항목 이름을 변경하거나 늘릴 수 있습니다(예: 사전 좌석 지정, 라운지, 변경 수수료, 기내 판매). 삭제한 항목의 지난 기록은 남아 있고 화면에만 표시되지 않습니다. 모든 지점에 같은 항목이 적용됩니다.</p><div id="stSetL">${its.map((x,i)=>`<div class="fields" data-si="${i}"><label class="fld fgrow"><span>항목 ${i+1}</span><input type="text" data-sn="${i}" value="${esc(x.nm)}"></label><button class="btn sm" data-sup="${i}" ${i?'':'disabled'}>↑</button><button class="btn sm" data-sdn="${i}" ${i<its.length-1?'':'disabled'}>↓</button><button class="btn sm danger" data-sdel="${i}" ${its.length>1?'':'disabled'}>삭제</button></div>`).join('')}</div><div class="fields"><button class="btn sm" id="stSetAdd">항목 추가</button><button class="btn sm" id="stSetDef">기본 항목 복원</button></div></div>`;}
function stDsrWire(){const el=$('stDsr'),cur=()=>[$('stSel').value,$('stDay').value];
  el.addEventListener('change',e=>{const [st,day]=cur(),k=st+'|'+day,i=e.target;
    if(i.dataset.ds!=null){const D=stRec('dsr',k)||{},V=Object.assign({},D.v||{}),a=(V[i.dataset.ds]||['','']).slice();a[+i.dataset.i]=i.value===''?'':Math.max(0,+i.value);V[i.dataset.ds]=a;stPut('dsr',k,{v:V,cur:D.cur||stCur(st)});stKpiOnly();return;}
    if(i.id==='stDsrRm'){const D=stRec('dsr',k)||{};stPut('dsr',k,{v:D.v||{},cur:D.cur||stCur(st),rm:i.value.trim()});stKpiOnly();return;}
    if(i.id==='stCur'){stPut('stc','cur|'+st,{v:i.value});const D=stRec('dsr',k);if(D)stPut('dsr',k,{cur:i.value});stKpiOnly();return;}
    if(i.dataset.sn!=null){const its=dsrItems().map(x=>Object.assign({},x));its[+i.dataset.sn].nm=i.value.trim()||its[+i.dataset.sn].nm;stPut('stc','dsr',{v:its});stDsrRender(st,day);}});
  el.addEventListener('click',e=>{const [st,day]=cur(),b=e.target.closest('button');if(!b)return;let its=dsrItems().map(x=>Object.assign({},x));
    if(b.id==='stDsrSet'){ST.set=!ST.set;stDsrRender(st,day);return;}
    if(b.id==='stSetAdd'){its.push({id:'i'+Date.now().toString(36),nm:'새 항목'});}
    else if(b.id==='stSetDef'){its=DSR0.map(x=>Object.assign({},x));}
    else if(b.dataset.sup!=null){const i=+b.dataset.sup;[its[i-1],its[i]]=[its[i],its[i-1]];}
    else if(b.dataset.sdn!=null){const i=+b.dataset.sdn;[its[i+1],its[i]]=[its[i],its[i+1]];}
    else if(b.dataset.sdel!=null){its.splice(+b.dataset.sdel,1);}else return;
    stPut('stc','dsr',{v:its});stDsrRender(st,day);});}
function stKpiOnly(){setTimeout(()=>{const a=document.activeElement,sel=a&&a.dataset&&a.dataset.ds!=null?`[data-ds="${a.dataset.ds}"][data-i="${a.dataset.i}"]`:a&&a.id?'#'+a.id:null;try{renderStn();}catch(e){}if(sel){const n=document.querySelector('#stDsr '+sel)||document.querySelector(sel);if(n)try{n.focus();}catch(e){}}},0);}
/* 비정상 보고 */
function stIrrList(st,day){plnInit();const o=[];for(const k in DB.irr){const r=DB.irr[k];if(r.del||r.st!==st||r.d!==day)continue;o.push(Object.assign({id:k},r));}return o.sort((a,b)=>(a.tm||'').localeCompare(b.tm||''));}
function stIrrRender(st,day){const el=$('stIrr');if(!el)return;const L=stIrrList(st,day),ed=canEdit(st,st),E=ST.irr,x=E&&E!=='new'?stRec('irr',E):null;
  const fns=[...new Set(ST.rows.map(r=>r.l.fn+' '+r.l.from+'–'+r.l.to))];
  const form=E?`<div class="stirrf"><div class="fields"><label class="fld"><span>편</span><select id="siFn"><option value="">(편과 관계없음)</option>${fns.map(f=>`<option${x&&x.fn===f?' selected':''}>${esc(f)}</option>`).join('')}</select></label><label class="fld"><span>종류</span><select id="siTy">${STIRR.map(t=>`<option${x&&x.ty===t?' selected':''}>${t}</option>`).join('')}</select></label><label class="fld"><span>발생 시각(현지)</span><input type="time" id="siTm" value="${esc((x&&x.tm)||'')}"></label><label class="fld"><span>상태</span><select id="siSt">${['진행 중','완료'].map(t=>`<option${x&&x.stt===t?' selected':''}>${t}</option>`).join('')}</select></label></div>
    <div class="fields"><label class="fld fgrow"><span>내용(무엇이 · 언제 · 어디서 · 몇 명/몇 개)</span><textarea id="siCt" rows="3" placeholder="예: 탑승 중 승객 1명 어지러움 호소, 공항 의료진 호출. 승객 하기 결정, 수하물 1개 내림">${esc((x&&x.ct)||'')}</textarea></label></div>
    <div class="fields"><label class="fld fgrow"><span>조치 · 후속</span><textarea id="siAc" rows="2" placeholder="예: 의료진 진찰 후 귀가. 다음 날 편으로 재예약, 보상 없음. 본사 운송팀 보고 완료">${esc((x&&x.act)||'')}</textarea></label></div>
    <div class="fields"><button class="btn pri sm" id="siSave">저장</button><button class="btn sm" id="siCancel">취소</button><span class="msg">저장하면 팀에 공유되고, 「보고문 복사」로 메일 · 메신저에 붙여넣을 수 있습니다.</span></div></div>`:'';
  el.innerHTML=`<h3>비정상 보고 <small>${esc(st)} · ${day} · 지연 · 결항 · 회항 · 수하물 · 승객 · 안전 등 그날 있었던 일을 기록</small><span class="mkfill"></span><button class="btn sm" id="siNew" ${ed&&!E?'':'disabled'}>새 보고</button><button class="btn sm" id="siCopyAll" title="운항 · 정시율 · 지연 코드 · DSR · 비정상 보고를 한 번에 복사">일일 보고 복사</button></h3>${form}
  ${L.length?`<div class="tscroll"><table class="slt"><tr><th>시각</th><th>편</th><th>종류</th><th>내용</th><th>조치 · 후속</th><th>상태</th><th>작성</th><th></th></tr>${L.map(r=>`<tr><td class="c mono">${esc(r.tm||'')}</td><td class="c mono">${esc(r.fn||'–')}</td><td class="c">${esc(r.ty)}</td><td class="l">${esc(r.ct||'').replace(/\n/g,'<br>')}</td><td class="l">${esc(r.act||'').replace(/\n/g,'<br>')}</td><td class="c"><span class="${r.stt==='완료'?'okc':'stw'}">${esc(r.stt||'진행 중')}</span></td><td class="c"><small>${esc(r.by||'')}${r.u?'<br>'+hTime(r.u).slice(5):''}</small></td><td class="c nw"><button class="btn sm" data-sie="${esc(r.id)}" ${ed?'':'disabled'}>수정</button> <button class="btn sm" data-sic="${esc(r.id)}">보고문 복사</button> <button class="btn sm danger" data-sid="${esc(r.id)}" ${ed?'':'disabled'}>삭제</button></td></tr>`).join('')}</table></div>`:E?'':'<p class="msg">이 날짜에 기록한 비정상 보고가 없습니다.</p>'}`;}
const stIrrTxt=(r,st,day)=>`[비정상 보고] ${st} ${day}${r.tm?' '+r.tm:''} · ${r.ty}${r.fn?' · '+r.fn:''}\n- 내용: ${(r.ct||'').replace(/\n/g,' ')}\n- 조치: ${(r.act||'').replace(/\n/g,' ')||'–'}\n- 상태: ${r.stt||'진행 중'}${r.by?' · 작성 '+r.by:''}`;
function stDayTxt(st,day){const L=ST.rows,dep=L.filter(r=>r.e.k==='D'),arr=L.filter(r=>r.e.k==='A'),fin=dep.filter(r=>!r.cnl&&r.T.df!=null&&!r.T.q&&(r.T.ac!=null||r.T.st==='DEP')),d15=fin.filter(r=>r.T.df<otpMin()).length;
  const out=[`[지점 일일 보고] ${st} ${DB.stn[st]?DB.stn[st].n:''} · ${day} (${DOWK[isoDow(dnum(day))]})${DB.ui.me?' · 작성 '+DB.ui.me:''}`,`■ 운항: 출발 ${dep.length}편 · 도착 ${arr.length}편 · 결항 ${dep.filter(r=>r.cnl).length+arr.filter(r=>r.cnl).length}편${fin.length?` · 출발 정시율(${otL()}) ${Math.round(d15/fin.length*100)}% (${d15}/${fin.length})`:''}`];
  const X=ST.pxs;if(X&&(X.b||X.ab))out.push(`■ 승객: 출발 예약 ${num(X.b)}명(${stAci(X.b-X.bc,X.bc,X.bi)})${X.nf?` · 탑승 ${num(X.f)}명(성인 ${num(X.f-X.fc)} · 소아 ${num(X.fc)} · 유아 ${num(X.fi)}) · 노쇼 ${num(X.ns)}명(${(X.fb?X.ns/X.fb*100:0).toFixed(1)}%) · 고쇼 ${num(X.gs)}명 [탑승 입력 ${X.nf}/${X.nd}편]`:''} / 도착 ${num(X.ab)}명(${stAci(X.ab-X.ac,X.ac,X.ai)})`);
  const dl=dep.filter(r=>!r.cnl&&r.T.df!=null&&!r.T.q&&r.T.df>=otpMin());{const q=dep.filter(r=>!r.cnl&&r.T.q);if(q.length)out.push(`■ 날짜 확인 필요(정시율 제외): ${q.map(r=>r.l.fn).join(', ')}`);}if(dl.length){out.push(`■ 지연(${otpMin()}분 이상)`);dl.forEach(r=>out.push(`  - ${r.l.fn} ${r.l.from}–${r.l.to} +${r.T.df}분 · ${r.dcs.length?r.dcs.map(x=>x[0]+(x[1]?' '+x[1]+'분':'')).join(', '):'코드 미입력'}${r.sop&&r.sop.rm?' · '+r.sop.rm:''}`));}
  const D=stRec('dsr',st+'|'+day);if(D&&D.v){const cu=D.cur||stCur(st);let t=0;const ls=dsrItems().map(x=>{const v=D.v[x.id];if(!v||(!v[0]&&!v[1]))return null;t+=+v[1]||0;return `${x.nm} ${v[0]?num(+v[0])+'건 ':''}${v[1]?num(+v[1])+' '+cu:''}`;}).filter(Boolean);if(ls.length)out.push(`■ DSR: ${ls.join(' · ')} / 합계 ${num(t)} ${cu}${D.rm?' ('+D.rm+')':''}`);}
  const IR=stIrrList(st,day);if(IR.length){out.push(`■ 비정상 ${IR.length}건`);IR.forEach(r=>out.push(`  - ${r.tm||''} ${r.ty}${r.fn?' · '+r.fn:''}: ${(r.ct||'').replace(/\n/g,' ')} → ${(r.act||'').replace(/\n/g,' ')||'–'} (${r.stt||'진행 중'})`));}
  return out.join('\n');}
function stCopy(t,ok){navigator.clipboard.writeText(t).then(()=>noticeMsg(ok),()=>noticeMsg('복사하지 못했습니다. 브라우저의 클립보드 권한을 확인하세요.',1));}
function stIrrWire(){const el=$('stIrr'),cur=()=>[$('stSel').value,$('stDay').value];
  el.addEventListener('click',e=>{const [st,day]=cur(),b=e.target.closest('button');if(!b)return;
    if(b.id==='siNew'){ST.irr='new';stIrrRender(st,day);return;}
    if(b.id==='siCancel'){ST.irr=null;stIrrRender(st,day);return;}
    if(b.id==='siSave'){const o={st,d:day,fn:$('siFn').value,ty:$('siTy').value,tm:$('siTm').value,stt:$('siSt').value,ct:$('siCt').value.trim(),act:$('siAc').value.trim()};if(!o.ct){noticeMsg('내용을 입력해 주세요.',1);return;}if(ST.irr!=='new'&&recStale('irr',ST.irr,ST.itok)){noticeMsg(recStaleT(),1);return;}
      const id=ST.irr==='new'?'R'+Date.now().toString(36)+Math.random().toString(36).slice(2,5):ST.irr;stPut('irr',id,o);ST.irr=null;renderStn();noticeMsg('비정상 보고를 저장했습니다.');return;}
    if(b.id==='siCopyAll'){stCopy(stDayTxt(st,day),'지점 일일 보고를 복사했습니다. 메일 · 메신저에 붙여넣으세요.');return;}
    if(b.dataset.sie){ST.irr=b.dataset.sie;ST.itok=recTok('irr',ST.irr);stIrrRender(st,day);return;}
    if(b.dataset.sic){const r=stRec('irr',b.dataset.sic);if(r)stCopy(stIrrTxt(r,st,day),'보고문을 복사했습니다.');return;}
    if(b.dataset.sid){ask('이 비정상 보고를 삭제하시겠습니까?').then(ok=>{if(!ok)return;stDel('irr',b.dataset.sid);renderStn();});}});}
function stnInit(){$('stView').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;u().stv=b.dataset.v;dirty();ST.dc=null;renderStn();});let rz=0;window.addEventListener('resize',()=>{if($('pStn').hidden)return;clearTimeout(rz);rz=setTimeout(renderStn,250);});stDcWire();stDsrWire();stIrrWire();$('stDayCopy').addEventListener('click',()=>stCopy(stDayTxt($('stSel').value,$('stDay').value),'지점 일일 보고를 복사했습니다. 메일 · 메신저에 붙여넣으세요.'));$('stDayRpt').addEventListener('click',()=>{SRP.st=$('stSel').value;SRP.k='D';SRP.d=$('stDay').value||today();go('srp');});}
/* 오늘 할 일: 지연 코드 미입력(어제 · 오늘, 15분 이상 지연한 출발 편) */
function stNeedDc(stf){if(typeof LV==='undefined'||!LV.upd)return [];const t=dnum(today()),L=genLegs((t-2)*1440,(t+1)*1440),out=[];
  for(const l of L){if(l.cnl||(stf&&l.from!==stf))continue;const T=stTimes(l,'D');if(!T.o||T.o.qD||T.st==='CNL'||T.df==null||T.df<dcMin()||(T.ac==null&&T.st!=='DEP'))continue;const s=sopOf(l);if(s&&s.dc&&s.dc.length)continue;const ld=dstr(Math.floor((l.dep+sOff(l.from,l.dep))/1440));if(dnum(ld)<t-1)continue;out.push({l,d:T.df,ld});}
  return out.sort((a,b)=>b.d-a.d);}

/* 짝 보기: 같은 기재의 도착(왼쪽) ↔ 다음 출발(오른쪽) — 턴어라운드 한 줄 */
function stPairs(){const R=ST.rows,A=R.filter(x=>x.e.k==='A'),D=R.filter(x=>x.e.k==='D').sort((x,y)=>x.l.dep-y.l.dep),used=new Set(),P=[];
  for(const a of A){let d=null;if(a.l.tail&&a.l.tail!=='TRAY')d=D.find(x=>!used.has(x)&&x.l.tail===a.l.tail&&x.l.dep>=a.l.arr&&x.l.dep-a.l.arr<20*60)||null;if(d)used.add(d);P.push({a,d,t:a.e.t});}
  D.forEach(d=>{if(!used.has(d))P.push({a:null,d,t:d.e.t});});return P.sort((x,y)=>x.t-y.t);}
/* 지상시간(턴어라운드) — 같은 기재의 도착(STA) → 다음 출발(STD).
   계획 = STD − STA, 예상 · 실제 = (실제 또는 예상 출발) − (실제 또는 예상 도착), 최소 = 「설정 → 점검 기준 → 최소 지상시간」(기종 · 국내/국제별).
   짝이 없으면 같은 기재의 바로 앞 도착 · 다음 출발을 찾아(바차트 표시 기간 안) 체류 시간을 보여 줌 */
function stGt(a,d,st,clock,short){const T=(d||a).t,dd=x=>dstr(Math.floor((x+sOff(st,x))/1440)).slice(5),R=[];
  if(a&&d){const pl=d.l.dep-a.l.arr,at=a.T.ac!=null?a.T.ac:a.T.es,dt=d.T.ac!=null?d.T.ac:d.T.es,hasX=at!=null||dt!=null,
      x=(dt!=null?dt:d.l.dep)-(at!=null?at:a.l.arr),kind=a.T.ac!=null&&d.T.ac!=null?'실제':'예상',mg=T?minTurn(a.l,d.l,T):null,v=hasX?x:pl,bad=mg!=null&&v<mg;
    const tip=`계획 지상시간 = 출발 계획(STD ${clock(d.l.dep)}) − 도착 계획(STA ${clock(a.l.arr)})${hasX?` · ${kind} = ${kind==='실제'?'실제':'예상 · 실제'} 출발 − ${kind==='실제'?'실제':'예상 · 실제'} 도착`:''}${mg!=null?` · 최소 지상시간 ${dur(mg)}(설정 → 점검 기준)`:''}`;
    if(short)return `계획 지상 ${dur(pl)}${hasX&&x!==pl?` · ${kind} ${dur(x)}`:''}${bad?` · 최소 ${dur(mg)} 미달`:''}`;
    return `<div class="stgt" title="${esc(tip)}"><span class="stgk">계획</span> <b>${dur(pl)}</b>${hasX&&x!==pl?`<br><span class="stgk">${kind}</span> <b class="${x<pl?'stw':''}">${dur(x)}</b>`:''}${bad?`<br><span class="neg">⚠ 최소 ${dur(mg)} 미달</span>`:mg!=null?`<br><small class="msg">최소 ${dur(mg)}</small>`:''}</div>`;}
  if(!T)return short?'기재 미배정':'<small class="msg">기재 미배정</small>';
  const L=(ST.byT&&ST.byT[T.id])||[];
  if(a){const n=L.filter(l=>l.from===st&&l.dep>=a.l.arr&&!l.cnl).sort((x,y)=>x.dep-y.dep)[0];
    if(n){const g=n.dep-a.l.arr;return short?`${tL('다음 출발','Next dep')} ${n.fn} ${dd(n.dep)} ${clock(n.dep)} · ${tL('체류','Ground')} ${dur(g)}`:`<div class="stgt" title="이 날 안에 이어지는 출발이 없어, 같은 기재의 다음 출발까지 시간을 표시합니다"><span class="stgk">체류</span> <b>${dur(g)}</b><br><small class="msg">다음 출발 ${esc(n.fn)} ${dd(n.dep)} ${clock(n.dep)}</small></div>`;}
    return short?'다음 출발 없음(표시 기간 안)':'<div class="stgt" title="바차트 표시 기간 안에 이 기재가 이 공항에서 다시 출발하는 편이 없습니다(기지 체류 또는 표시 기간 밖)"><small class="msg">다음 출발 없음<br>(표시 기간 안)</small></div>';}
  const pv=L.filter(l=>l.to===st&&l.arr<=d.l.dep&&!l.cnl).sort((x,y)=>y.arr-x.arr)[0];
  if(pv){const g=d.l.dep-pv.arr;return short?`${tL('앞 도착','Previous arr')} ${pv.fn} ${dd(pv.arr)} ${clock(pv.arr)} · ${tL('체류','Ground')} ${dur(g)}`:`<div class="stgt" title="이 날 안에 앞선 도착이 없어, 같은 기재의 바로 앞 도착부터 시간을 표시합니다"><span class="stgk">체류</span> <b>${dur(g)}</b><br><small class="msg">앞 도착 ${esc(pv.fn)} ${dd(pv.arr)} ${clock(pv.arr)}</small></div>`;}
  return short?'앞 도착 없음(첫 출발)':'<div class="stgt" title="바차트 표시 기간 안에 이 기재가 이 공항에 앞서 도착한 편이 없습니다(기지 출발 또는 표시 기간 밖)"><small class="msg">앞 도착 없음<br>(첫 출발 · 기지)</small></div>';}
function stPairHtml(st,clock){const P=stPairs(),N=18;if(!P.length)return `<tr><td class="c">이 날짜에 이 지점을 출발 · 도착하는 편이 없습니다.</td></tr>`;
  if(window.innerWidth<=760)return stPairCards(P,clock);
  const tm=x=>{const T=x.T,ch=T.df!=null&&T.df!==0;return `<td class="c mono">${ch||x.cnl?'<s>':''}${clock(T.pl)}${ch||x.cnl?'</s>':''}</td><td class="c mono">${T.ac!=null?'<b>'+clock(T.ac)+'</b><small> 실제</small>'+(T.q?QMK:''):T.es!=null?clock(T.es)+'<small> 예상</small>':'–'}</td>`;};
  const df=x=>{const T=x.T;return x.cnl?'<b class="neg">결항</b>':T.df==null?'–':T.df>=1?`<b class="${T.df>=otpMin()?'neg':'stw'}">+${T.df}</b>`:T.df<=-1?`<span class="okc">−${-T.df}</span>`:'<span class="okc">정시</span>';};
  const stt=x=>x.T.st?`<span class="lvst s${x.T.st}">${STSN[x.T.st]||x.T.st}</span>`:x.T.o?'<span class="lvst sN">예정</span>':'<small class="msg">–</small>';
  const ot=(x,k)=>{const c=k==='A'?x.l.from:x.l.to;return `<td class="c mono" title="${esc((DB.stn[c]||{}).n||'')}">${c}</td>`;};
  const emp=n=>`<td class="stemp" colspan="${n}"></td>`;
  const dc=x=>{const need=!x.cnl&&x.T.df!=null&&!x.T.q&&x.T.df>=dcMin()&&(x.T.ac!=null||x.T.st==='DEP');return `<td class="l nw">${x.dcs.length?x.dcs.map(c=>`<span class="stdc" title="${esc(dcTxt(c[0]))}">${esc(c[0])}${c[1]?' '+c[1]:''}</span>`).join(' '):need?'<span class="stneed">미입력</span> ':''}<button class="btn sm" data-stdc="${esc(x.l.id)}">${x.dcs.length?'수정':'코드'}</button></td>`;};
  let h=`<tr class="stgh"><th colspan="6" class="sta">도착</th><th colspan="2">기재 · 지상</th><th colspan="7" class="std">출발</th><th colspan="2">승객</th><th></th></tr><tr><th>편명</th><th>출발지</th><th>STA</th><th>예상 · 실제</th><th>차이(분)</th><th>상태</th><th>기재 · 기종</th><th title="같은 기재의 도착(STA) → 다음 출발(STD) 사이 시간">지상시간<br><small>계획 · 예상/실제</small></th><th>편명</th><th>목적지</th><th>STD</th><th>예상 · 실제</th><th>차이(분)</th><th>상태</th><th>지연 코드</th><th>도착 승객<br><small>탑승(없으면 예약)</small></th><th>출발 승객<br><small>예약 → 탑승 · 노쇼</small></th><th>단체 · 메모 · 카운터</th></tr>`;
  for(const p of P){const a=p.a,d=p.d,l=(d||a).l,t=(d||a).t,rg=d&&d.T.o&&d.T.o.reg||a&&a.T.o&&a.T.o.reg||'',gt=a&&d?(d.T.ac||d.T.es||d.l.dep)-(a.T.ac||a.T.es||a.l.arr):null,gp=a&&d?d.l.dep-a.l.arr:null;
    const memo=[a,d].filter(Boolean).map(x=>{const g=grpSum(x.l);return (g.n?`<span class="${g.nn?'st-nn':'st-ok'}" title="블록 · 인센티브 대장">${x.e.k==='A'?'도착':'출발'} 단체 ${g.tot}석${g.nn?' · 노네임 '+g.nn:''}</span> `:'')+(x.l.memo?`<span title="바차트 선택 상세의 메모">${esc(x.l.memo)}</span> `:'');}).join('')+(d?`<small class="msg">카운터 ${esc(d.ct)}</small>`:'');
    h+=`<tr class="${ST.dc&&d&&ST.dc===d.l.id?'on':''}${(a&&a.cnl)||(d&&d.cnl)?' stcnl':''}">`+(a?`<td class="c mono"><b>${a.l.fn}</b></td>${ot(a,'A')}${tm(a)}<td class="c">${df(a)}</td><td class="c">${stt(a)}</td>`:emp(6))+
      `<td class="c mono stmid">${rg&&t&&rg.replace(/^HL/,'')!==t.id.replace(/^HL/,'')?`<s>${esc(t.id)}</s> <b>${esc(rg)}</b>`:t?esc(t.id):'미배정'} <small>${t?TYPES[t.type].code:''}</small></td><td class="c mono stmid">${stGt(a,d,st,clock)}</td>`+
      (d?`<td class="c mono"><b>${d.l.fn}</b></td>${ot(d,'D')}${tm(d)}<td class="c">${df(d)}</td><td class="c">${stt(d)}</td>${dc(d)}`:emp(7))+
      `<td class="c nw stpx">${a?stPaxCell(a,'A')+stPxBtn(a.l):''}</td><td class="c nw stpx">${d?stPaxCell(d,'D')+stPxBtn(d.l):''}</td><td class="l">${memo}</td></tr>`;
    if(d&&ST.dc===d.l.id)h+=stDcEditor(d.l,d.T,d.sop).replace('colspan="16"','colspan="'+N+'"');
    for(const x of [a,d])if(x&&ST.px===x.l.id)h+=stPxEditor(x.l,N);}
  return h;}
function stPairCards(P,clock){const ln=(x,k)=>{const T=x.T,ch=T.df!=null&&T.df!==0,c=k==='A'?x.l.from:x.l.to;return `<div class="stpl ${k==='A'?'a':'d'}"><span class="stpk">${k==='A'?'도착':'출발'}</span><b class="mono">${x.l.fn}</b> <span class="mono">${k==='A'?c+' →':'→ '+c}</span> <span class="mono">${ch||x.cnl?'<s>':''}${clock(T.pl)}${ch||x.cnl?'</s>':''}</span>${T.ac!=null?` <b class="mono">${clock(T.ac)}</b>`:T.es!=null?` <span class="mono">${clock(T.es)}예상</span>`:''} ${x.cnl?'<b class="neg">결항</b>':T.df>=1?`<b class="${T.df>=otpMin()?'neg':'stw'}">+${T.df}</b>`:T.df<=-1?`<span class="okc">−${-T.df}</span>`:''}${k==='D'?` ${x.dcs.map(c=>`<span class="stdc">${esc(c[0])}${c[1]?' '+c[1]:''}</span>`).join(' ')}<button class="btn sm" data-stdc="${esc(x.l.id)}">${x.dcs.length?'코드 수정':'코드'}</button>`:''}<div class="stpxl">${stPaxCell(x,k)}${stPxBtn(x.l)}</div></div>`;};
  return `<tr><td class="stcards">${P.map(p=>{const t=(p.d||p.a).t;return `<div class="stpc"><div class="stph mono">${t?esc(t.id)+' · '+TYPES[t.type].code:'미배정'}</div><div class="stphg">${stGt(p.a,p.d,ST.st,clock,1)}</div>${p.a?ln(p.a,'A'):''}${p.d?ln(p.d,'D'):''}${p.d&&ST.dc===p.d.l.id?`<table class="stin1">${stDcEditor(p.d.l,p.d.T,p.d.sop)}</table>`:''}${[p.a,p.d].filter(x=>x&&ST.px===x.l.id).map(x=>`<table class="stin1">${stPxEditor(x.l,1)}</table>`).join('')}</div>`;}).join('')}</td></tr>`;}
