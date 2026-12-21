/* ── 자료 신뢰: 자료 상태(원천별 마지막 갱신 · 늦음) · 지표 정의(KPI 사전) ── */
// 지표 정의: 이름 → [정의 · 계산, 출처, 갱신]
const KPIDEF={
  '운항 편':['선택 기간 · 조건의 스케줄 편수(결항 제외)','스케줄','스케줄을 수정할 때'],
  '공급석':['편마다 배정 기재의 좌석 수를 더한 값','기재 · 스케줄','스케줄 · 기재를 수정할 때'],
  '예약':['편마다 마지막 기준일의 예약 인원(성인+소아, 유아 제외)을 더한 값','예약 입력(사내)','입력할 때마다'],
  '예약률':['예약 ÷ 공급석 × 100','예약 입력 · 기재','입력할 때마다'],
  '잔여석':['공급석 − 예약','예약 입력 · 기재','입력할 때마다'],
  '7일 예약 증감':['마지막 기준일 예약 − 7일 전 기준일 예약','예약 입력(사내)','입력할 때마다'],
  '목표 대비':['예약률 − 목표 예약률(출발 전 일수별 목표 페이스), %p','예약 입력 · 월 목표','입력할 때마다'],
  '전년 대비':['같은 편명 · 같은 출발 요일의 전년(364일 전) 같은 시점 예약 대비 증감률','예약 입력(전년 기록)','입력할 때마다'],
  '평균운임':['평균운임을 입력한 편의 평균(원)','예약 입력(매출)','입력할 때마다'],
  '매출(여객+부가)':['여객 매출 + 부가 매출','예약 입력(매출)','입력할 때마다'],
  '공급석당 매출':['(여객 매출 + 부가 매출) ÷ 공급석(RASK와 비슷한 지표, 거리 반영 안 함)','예약 입력 · 기재','입력할 때마다'],
  '블록·인센티브 · 노네임':['블록 · 인센티브로 잡은 좌석 합 · 그중 명단이 없는 좌석','블록 · 인센티브 대장','등록 · 수정할 때'],
  '탑승률(실적 입력 편)':['탑승 인원 ÷ 공급석, 탑승 실적을 입력한 편만','예약 입력(탑승)','입력할 때마다'],
  '입력률 · 7일 경과 편':['예약 입력이 있는 편 ÷ 전체 편 · 마지막 입력이 7일 넘은 편 수','예약 입력(사내)','입력할 때마다'],
  '출발 정시율':['실제 출발이 계획보다 15분 미만 늦은 편 ÷ 출발한 편','실시간 운항(공항 공공데이터)','15분마다'],
  '예상 최종 예약률':['현재 예약률 + 같은 방향 노선 최근 91일 편의 같은 시점 이후 증가분 평균(요일 · 전년 6:4 반영)','예약 입력','입력할 때마다'],
  '노쇼율':['(예약 − (탑승 − 고쇼)) ÷ 예약','예약 입력(탑승 · 고쇼)','입력할 때마다'],
  '주간 운항(편)':['기간 운항 편 합 ÷ 일수 × 7(국내선은 한 번만)','항공포털 실적 · 실시간 수집','매일'],
  '주간 공급석(추정)':['편마다 기종 대표 좌석 또는 시장 자료 편당 공급석으로 추정한 좌석 합 ÷ 일수 × 7','항공포털 실적 · 실시간 수집 · 시장 분석','매일'],
  '주간 탑승객(실적)':['항공포털 날짜별 여객(유임+환승, 잠정치) 합 ÷ 일수 × 7','항공포털 일자별 통계','매일(전날까지)'],
  '탑승률(추정)':['항공포털 탑승객 ÷ 추정 공급석(여객 수가 있는 편만)','항공포털 · 추정 공급석','매일'],
  '자사 공급 점유':['자사 추정 공급석 ÷ 전체 추정 공급석','항공포털 실적 · 실시간 수집','매일'],
  '결항률':['결항 편 ÷ (운항 + 결항), 실시간 수집 기간만','실시간 수집','15분마다']};
/* 3.139.1 영어판 지표 정의 */
const KPIDEF_EN={
  '운항 편':['Flights','Scheduled flights in the selected period and filters (excluding cancellations)','Schedule','When the schedule changes'],
  '공급석':['Seats','Sum of seats on the aircraft assigned to each flight','Aircraft · schedule','When the schedule or aircraft change'],
  '예약':['Bookings','Sum of bookings at the latest snapshot per flight (adults + children, excluding infants)','Booking entry (internal)','On every entry'],
  '예약률':['Load factor','Bookings ÷ seats × 100','Booking entry · aircraft','On every entry'],
  '잔여석':['Seats left','Seats − bookings','Booking entry · aircraft','On every entry'],
  '7일 예약 증감':['7-day booking change','Bookings at the latest snapshot − bookings 7 days earlier','Booking entry (internal)','On every entry'],
  '목표 대비':['vs target','Load factor − target load factor (target pace by days to departure), pp','Booking entry · monthly target','On every entry'],
  '전년 대비':['YoY','Change vs bookings at the same point for the same flight number and weekday last year (364 days earlier)','Booking entry (prior-year records)','On every entry'],
  '평균운임':['Average fare','Average across flights with an average fare entered (KRW)','Booking entry (revenue)','On every entry'],
  '매출(여객+부가)':['Revenue (passenger + ancillary)','Passenger revenue + ancillary revenue','Booking entry (revenue)','On every entry'],
  '공급석당 매출':['Revenue per seat','(Passenger + ancillary revenue) ÷ seats (similar to RASK, without distance)','Booking entry · aircraft','On every entry'],
  '블록·인센티브 · 노네임':['Blocks / incentives · names pending','Seats held as blocks and incentives · of which without passenger names','Block / incentive register','On registration or edit'],
  '탑승률(실적 입력 편)':['Load factor (flights with results)','Boarded ÷ seats, flights with boarding results only','Booking entry (boarding)','On every entry'],
  '입력률 · 7일 경과 편':['Entry rate · flights over 7 days','Flights with booking entries ÷ all flights · flights whose last entry is over 7 days old','Booking entry (internal)','On every entry'],
  '출발 정시율':['Departure on-time rate','Flights departing less than 15 min late ÷ departed flights','Live operations (airport open data)','Every 15 minutes'],
  '예상 최종 예약률':['Forecast final load factor','Current load factor + average later pickup of same-direction flights in the last 91 days (weekday and prior year weighted 6:4)','Booking entry','On every entry'],
  '노쇼율':['No-show rate','(Bookings − (boarded − go-shows)) ÷ bookings','Booking entry (boarding · go-shows)','On every entry'],
  '주간 운항(편)':['Weekly flights','Flights in period ÷ days × 7 (domestic counted once)','Air portal results · live collection','Daily'],
  '주간 공급석(추정)':['Weekly seats (estimated)','Seats estimated per flight from typical aircraft seats or market data ÷ days × 7','Air portal results · live collection · market analysis','Daily'],
  '주간 탑승객(실적)':['Weekly passengers (actual)','Air portal daily passengers (revenue + transfer, provisional) ÷ days × 7','Air portal daily statistics','Daily (to yesterday)'],
  '탑승률(추정)':['Load factor (estimated)','Air portal passengers ÷ estimated seats (flights with passenger counts only)','Air portal · estimated seats','Daily'],
  '자사 공급 점유':['Our capacity share','Our estimated seats ÷ total estimated seats','Air portal results · live collection','Daily'],
  '결항률':['Cancellation rate','Cancelled ÷ (operated + cancelled), live collection period only','Live collection','Every 15 minutes']};
const kdTip=n=>{const d=KPIDEF[n];if(!d)return '';const e=SDL.lang==='en'&&KPIDEF_EN[n];return e?`${e[0]}: ${e[1]} · Source ${e[2]} · Updated ${e[3]}`:`${n}: ${d[0]} · 출처 ${d[1]} · 갱신 ${d[2]}`;};
const TRUST={c:null,at:0};
function salesLast(){if(TRUST.c&&Date.now()-TRUST.at<60e3)return TRUST.c;let u=0,by='';
  for(const k in DB.sales){const h=DB.sales[k];if(!h)continue;for(const d in h){const r=h[d];if(r&&r.u>u){u=r.u;by=r.by||'';}}}
  TRUST.c={u,by};TRUST.at=Date.now();return TRUST.c;}
const tsTxt=ms=>{if(!ms)return '';const d=new Date(ms),p=v=>String(v).padStart(2,'0');return `${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;};
const agoTxt=ms=>{const m=Math.round((Date.now()-ms)/60000);return m<1?'방금':m<60?m+'분 전':m<1440?Math.round(m/60)+'시간 전':Math.round(m/1440)+'일 전';};
const DSST={ok:['✓','정상'],late:['!','늦음'],none:['–','없음'],off:['○','꺼짐'],smp:['◇','예시']};
// 원천별 자료 상태: {k, nm, st, t(기준), src, go, note}
function dsrcRows(){const R=[],now=Date.now(),add=(k,nm,st,t,src,go,note)=>R.push({k,nm,st,t,src,go,note:note||''});
  {const s=salesLast();const smp=!!DB.ui.sample;if(s.u)add('sal','예약 입력',now-s.u>3*864e5?'late':'ok',`마지막 입력 ${tsTxt(s.u)}(${agoTxt(s.u)})`,'사내 입력','sales',(s.by?'입력 '+s.by:'')+(now-s.u>3*864e5?' · 3일 넘게 새 입력 없음':''));
    else add('sal','예약 입력',smp?'smp':'none',smp?'입력 자료 없음 — 예시 값 표시 중':'입력 자료 없음','사내 입력','sales',smp?'설정 「예시 값 표시」를 끄면 입력 자료만 보입니다':'');}
  {const on=typeof lvMode==='function'&&lvMode();if(!on)add('live','실시간 운항','off','꺼짐','인천국제공항공사 · 한국공항공사 공공데이터','live','실시간 운항 화면에서 켭니다');
    else add('live','실시간 운항',!LV.upd?'none':now-LV.upd>45*60e3?'late':'ok',LV.upd?`${tsTxt(LV.upd)}(${agoTxt(LV.upd)})`:'아직 받지 않음','인천국제공항공사 · 한국공항공사 공공데이터','live',LV.upd&&now-LV.upd>45*60e3?'45분 넘게 갱신 없음':'');}
  {const I=MSUP.A&&MSUP.A.idx,lag=I&&I.to?dnum(today())-dnum(I.to):null;
    add('supa','항공포털 실적(일자별)',!I?'none':lag>2?'late':'ok',I?`${I.from} ~ ${I.to}${I.upd?' · 갱신 '+I.upd.slice(5):''}`:'아직 받지 않음','항공정보포털(국토교통부) 일자별 통계','sup',I&&lag>2?`어제 자료가 없음(${lag-1}일 늦음)`:'매일 2회 자동 · 매월 5일 지난 40일 다시 받음');}
  {const X=MSUP.idx;add('supl','공급 동향 실시간 수집',X?(MSUP.err?'late':'ok'):(MSUP.err?'none':'none'),X?`마지막 갱신 ${(X.upd||'').slice(5)}`:'아직 받지 않음','공항 공공데이터(15분마다 수집)','sup',MSUP.err||'');}
  add('wx','공항 기상',WX.d?'ok':WX.err?'none':'none',WX.d?`${(WX.d.upd||'').slice(5)} 수집`:WX.err?'받지 못함':'불러오는 중','항공기상(METAR · TAF)','todo','');
  {let u=0;for(const k in (DB.fsv||{})){const o=DB.fsv[k];if(k!=='_cfg'&&o&&!o.del&&o.u>u)u=o.u;}const cfg=typeof svCfg==='function'&&svCfg();
    if(!cfg)add('fare','경쟁 운임 조사','off','조사 설정 없음','사내 주간 조사','fare','');else add('fare','경쟁 운임 조사',!u?'none':now-u>8*864e5?'late':'ok',u?`마지막 입력 ${tsTxt(u)}(${agoTxt(u)})`:'입력 없음','사내 주간 조사','fare',u&&now-u>8*864e5?'이번 주 조사가 아직 없음':'');}
  add('dem','방문객 통계 · 환율','ok',`방일객 ${DEM.upd||'–'} · 환율 ${DEMFX.upd||'–'}`,'JNTO · SingStat · 유럽중앙은행','dem','');
  {const c=typeof hub!=='undefined'&&hub;add('team','팀 공유',!c?'off':HS.last&&now-HS.last<5*60e3?'ok':'late',c?(HS.last?`마지막 동기화 ${tsTxt(HS.last)}`:'동기화 전'):'연결 안 됨','팀 공유 폴더','team',c?'':'혼자 쓰면 연결하지 않아도 됩니다');}
  return R;}
function dsrcBadge(st){const b=DSST[st]||DSST.none;return `<span class="dsb ds-${st}" title="${b[1]}"><i aria-hidden="true">${b[0]}</i>${b[1]}</span>`;}
function dsrcHTML(full){const R=dsrcRows();
  if(!full)return `<div class="hmbox dsrc"><h4>자료 상태 <span class="msg">${R.filter(r=>r.st==='late'||r.st==='none').length?'확인할 자료 있음':'모두 정상'}</span></h4>${R.map(r=>`<button class="hmr dsrow" data-dsgo="${r.go}" title="${esc(r.src+(r.note?' · '+r.note:''))}">${dsrcBadge(r.st)} <b>${esc(r.nm)}</b> <span class="msg">${esc(r.t)}</span></button>`).join('')}<div class="hmr"><button class="btn sm" data-dsgo="dsrc">자세히</button></div></div>`;
  return `<div class="tscroll"><table class="spt dstbl"><tr><th>자료</th><th>상태</th><th>기준(마지막 갱신)</th><th>출처</th><th>메모</th></tr>${R.map(r=>`<tr><td class="l"><b>${esc(r.nm)}</b></td><td class="c">${dsrcBadge(r.st)}</td><td class="l">${esc(r.t)}</td><td class="l">${esc(r.src)}</td><td class="l msg">${esc(r.note)}</td></tr>`).join('')}</table></div>
    <p class="msg">✓ 정상 · ! 늦음(기준 시간보다 오래됨) · – 없음 · ○ 꺼짐 · ◇ 예시. 숫자 카드에 마우스를 올리면 그 지표의 정의 · 출처가 나옵니다(→ 도움말 「지표 정의」).</p>`;}
function dsrcGo(k){if(k==='dsrc'){dsrcOpen();return;}if(k==='team'){const b=$('teamBtn');if(b)b.click();return;}if(k==='dem'){try{go('mkt');}catch(e){}return;}try{go(k);}catch(e){}}
function dsrcOpen(){let d=$('dsrcDlg');if(!d){d=document.createElement('div');d.className='gdlg';d.id='dsrcDlg';d.innerHTML='<div class="gbox" role="dialog" aria-label="자료 상태"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3>자료 상태 — 숫자의 기준 시각 · 출처</h3><button class="btn sm" id="dsrcX">닫기</button></div><div id="dsrcB"></div></div>';document.body.appendChild(d);
    d.addEventListener('click',e=>{if(e.target===d||e.target.id==='dsrcX')d.hidden=true;});}
  $('dsrcB').innerHTML=dsrcHTML(true);d.hidden=false;}
document.addEventListener('click',e=>{const b=e.target.closest('[data-dsgo]');if(!b)return;dsrcGo(b.dataset.dsgo);});

/* ── 조치 센터: 확인 필요 항목 → 담당 · 조치 · 기한 · 상태 · 결과 (DB.act, 팀 공유) ── */
const ACTST={o:'열림',p:'진행 중',d:'완료',h:'보류'};
const stripT=t=>String(t||'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
function actKey(c,t,b){const m=/data-([a-z0-9]+)="([^"]*)"/.exec(b||'');let id=m?m[2]:stripT(t).slice(0,40);if(c==='spd')id=stripT(t).slice(0,10)+today().slice(0,7);
  return c+'|'+id+((c==='wx'||c==='lv'||c==='fs')?'|'+today():'');}
const actGet=k=>{plnInit();const r=DB.act[k];return r&&!r.del?r:null;};
function actLegB(k){const id=k.split('|').slice(1).join('|');const h=DB.sales[id];if(!h)return null;const ks=Object.keys(h).sort();for(let i=ks.length-1;i>=0;i--)if(h[ks[i]]&&h[ks[i]].b!=null)return h[ks[i]].b;return null;}
function actChip(k){const r=k&&actGet(k);if(!r)return '';const late=r.st!=='d'&&r.due&&r.due<today();return ` <span class="actchip st-${r.st}${late?' late':''}" title="${esc((r.what||'')+(r.res?' · 결과: '+r.res:''))}">${ACTST[r.st]||''}${r.who?' · '+esc(r.who):''}${r.due&&r.st!=='d'?' · ~'+r.due.slice(5):''}${late?' · 기한 지남':''}</span>`;}
function actBtn(x){const r=actGet(x.ak);return ` <button class="btn sm" data-hact="${esc(x.ak)}" data-hacat="${esc(x.c)}" data-hatxt="${esc(stripT(x.t).slice(0,120))}">${r?'조치 기록':'조치'}</button>`;}
function actEff(r){if(r.b0==null)return '';const b=actLegB(r.k);if(b==null)return '';const d=b-r.b0;return `조치 후 예약 ${d>=0?'+':'−'}${Math.abs(d)}명`;}
function actPanel(){plnInit();const L=Object.values(DB.act).filter(r=>r&&!r.del),t0=today();if(!L.length)return `<div class="hmhd"><h3>조치 기록</h3></div><p class="msg">「확인 필요」 항목의 「조치」를 눌러 담당자 · 조치 내용 · 기한을 적으면 여기에 모이고 팀과 공유됩니다. 완료 후 결과를 적어 두면 어떤 조치가 효과가 있었는지 남습니다.</p>`;
  const open=L.filter(r=>r.st!=='d').sort((a,b)=>(a.due||'9')<(b.due||'9')?-1:1),done=L.filter(r=>r.st==='d'&&(Date.now()-(r.u||0))<45*864e5).sort((a,b)=>(b.u||0)-(a.u||0)).slice(0,10);
  const row=r=>{const late=r.st!=='d'&&r.due&&r.due<t0,ef=actEff(r);return `<tr><td class="c"><span class="actchip st-${r.st}${late?' late':''}">${ACTST[r.st]}${late?' · 기한 지남':''}</span></td><td class="l"><span class="msg">${esc((HMCAT[r.c]||[''])[0])}</span> ${esc(r.txt||'')}</td><td class="l">${esc(r.what||'')}${r.res?`<br><span class="msg">결과: ${esc(r.res)}</span>`:''}</td><td class="c">${esc(r.who||'')}</td><td class="c mono">${r.due?r.due.slice(5):''}</td><td class="c">${ef?`<span class="${ef.includes('+')?'pos':'neg'}">${ef}</span>`:''}</td><td class="c"><button class="btn sm" data-hact="${esc(r.k)}">열기</button></td></tr>`;};
  return `<div class="hmhd"><h3>조치 기록 <span class="tcn">${open.length}</span></h3><span class="msg">진행 중 ${open.filter(r=>r.st==='p').length} · 기한 지남 ${open.filter(r=>r.due&&r.due<t0).length} · 최근 완료 ${done.length}</span></div>
    <div class="tscroll"><table class="spt acttbl"><tr><th>상태</th><th>항목</th><th>조치 · 결과</th><th>담당</th><th>기한</th><th>효과</th><th></th></tr>${open.map(row).join('')}${done.length?`<tr><td colspan="7" class="l msg">최근 완료(45일)</td></tr>`+done.map(row).join(''):''}</table></div>`;}
function actOpen(k,cat,txt){plnInit();const r=DB.act[k]&&!DB.act[k].del?DB.act[k]:null;let d=$('actDlg');
  if(!d){d=document.createElement('div');d.className='gdlg';d.id='actDlg';d.hidden=true;document.body.appendChild(d);d.addEventListener('click',e=>{if(e.target===d)d.hidden=true;});}
  const users=[...new Set(Object.values((DB.adm&&DB.adm.users)||{}).filter(x=>!x.del).map(x=>x.nm||x.name).filter(Boolean))],me=DB.ui.me||'';
  d.innerHTML=`<div class="gbox" role="dialog" aria-label="조치 기록" style="width:min(560px,100%)"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3>조치 기록</h3><button class="btn sm" id="actX">닫기</button></div>
    <p class="msg"><b>${esc((HMCAT[cat||(r&&r.c)]||[''])[0])}</b> · ${esc(txt||(r&&r.txt)||'')}</p>
    <div class="fields actf"><label class="fld"><span>담당자</span><input id="actWho" list="actWhoL" value="${esc(r?r.who||'':me)}"><datalist id="actWhoL">${users.map(n=>`<option value="${esc(n)}">`).join('')}</datalist></label>
    <label class="fld"><span>기한</span><input type="date" id="actDue" value="${esc(r?r.due||'':'')}"></label>
    <label class="fld"><span>상태</span><select id="actSt">${Object.entries(ACTST).map(([v,t])=>`<option value="${v}"${(r?r.st:'p')===v?' selected':''}>${t}</option>`).join('')}</select></label></div>
    <label class="fld" style="display:block"><span>조치 내용</span><textarea id="actWhat" rows="3" style="width:100%" placeholder="예: 하위 운임 2주 재오픈, 여행사 3곳 판촉 요청">${esc(r?r.what||'':'')}</textarea></label>
    <label class="fld" style="display:block"><span>결과 · 효과</span><textarea id="actRes" rows="2" style="width:100%" placeholder="완료 후 결과(예: 7일간 예약 +18명)">${esc(r?r.res||'':'')}</textarea></label>
    ${r&&r.b0!=null?`<p class="msg">조치 기록 때 예약 ${r.b0}명${actEff(r)?' → '+actEff(r):''}</p>`:''}
    <p class="msg">${r?`기록 ${esc(r.by||'')} ${tsTxt(r.u)}`:'저장하면 팀 공유 폴더로 함께 봅니다.'}</p>
    <div style="display:flex;gap:6px;justify-content:flex-end">${r?'<button class="btn" id="actDel">기록 삭제</button>':''}<button class="btn pri" id="actSave">저장</button></div></div>`;
  d.hidden=false;$('actX').onclick=()=>{d.hidden=true;};
  $('actSave').onclick=()=>{const o=Object.assign({},r||{k,c:cat,txt,at:Date.now(),b0:actLegB(k)});o.who=$('actWho').value.trim();o.due=$('actDue').value;o.st=$('actSt').value;o.what=$('actWhat').value.trim();o.res=$('actRes').value.trim();if(o.st==='d'&&!o.doneAt)o.doneAt=Date.now();delete o.del;
    planSave('act',k,o);dirty();try{saveNow();}catch(e){}d.hidden=true;try{renderTodo();}catch(e){}};
  const dl=$('actDel');if(dl)dl.onclick=()=>{planSave('act',k,Object.assign({},r,{del:1}));dirty();d.hidden=true;try{renderTodo();}catch(e){}};}
document.addEventListener('click',e=>{const b=e.target.closest('[data-hact]');if(!b)return;e.stopPropagation();actOpen(b.dataset.hact,b.dataset.hacat,b.dataset.hatxt);},true);

/* ── 보안 기록(DB.aud, 팀 공유): 로그인 · 실패 · 로그아웃 · 비밀번호 · ID 발급 · 권한 변경 ── */
const AUDT={login:'로그인',fail:'로그인 실패',logout:'로그아웃',pw:'비밀번호 변경',recover:'비밀번호 재설정',reset:'비밀번호 초기화',issue:'ID 발급',perm:'권한 변경'};
function audLog(t,x,det){try{plnInit();const id='A'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);const by=(()=>{try{const m=meUser();return m?m.nm:(u().me||'');}catch(e){return u().me||'';}})();
  planSave('aud',id,Object.assign({id,t,who:x?(x.nm||'')+(x.lid?' ('+x.lid+')':''):'',uid:(x&&x.id)||'',det:det||'',at:Date.now(),dev:(u().dev||''),ua:(typeof admBr==='function'?admBr(navigator.userAgent||''):'')},typeof admDev==='function'?(d=>({os:d.os,br:d.br}))(admDev()):{}));   // 3.37.0: OS · 브라우저
  if(by)DB.aud[id].by=by;const ks=Object.keys(DB.aud);if(ks.length>600){ks.sort((a,b)=>(DB.aud[a].at||0)-(DB.aud[b].at||0)).slice(0,ks.length-600).forEach(k=>delete DB.aud[k]);}dirty();const ad=$('usAud');if(ad&&!ad.hidden)ad.innerHTML=audHTML();}catch(e){}}
function audHTML(){plnInit();const L=Object.values(DB.aud||{}).filter(r=>r&&!r.del).sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,100);
  return `<h4 class="mkh4">보안 기록 <small class="msg">최근 100건 · 로그인 · 실패 · 로그아웃 · 비밀번호 · ID 발급 · 권한 변경 · 팀 공유 폴더로 함께 쌓임</small></h4>${L.length?`<div class="tscroll" style="max-height:260px"><table class="spt"><tr><th>시각</th><th>구분</th><th>대상</th><th>내용</th><th>처리한 사람</th><th>기기</th></tr>${L.map(r=>`<tr><td class="c mono">${tsTxt(r.at)}</td><td class="c"><span class="${r.t==='fail'?'neg':''}">${r.t==='fail'?'⚠ ':''}${esc(AUDT[r.t]||r.t)}</span></td><td class="l">${esc(r.who||'')}</td><td class="l">${esc(r.det||'')}</td><td class="c">${esc(r.by||'')}</td><td class="c mono"><small>${esc((r.dev||'')+' '+(r.ua||''))}</small></td></tr>`).join('')}</table></div>`:'<p class="msg">아직 기록이 없습니다. 계정을 쓰기 시작하면 쌓입니다.</p>'}`;}
