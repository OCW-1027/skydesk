/* ═════════ 홈(빌드 3.18.0): 현황 띠 · 확인 필요 목록 · 오른쪽 요약 + 공항 기상(A1) · 아침 브리핑(A2) ═════════
   확인 필요 항목은 기존 「오늘 할 일」 계산(todoCalc)을 그대로 쓰고, 한 목록으로 합쳐 긴급 → 주의 → 참고 순으로 보여 줌 */
const liveRaw=()=>{let d='';try{d=lvCfg().drv||'';}catch(e){}if(!/live\.json(\?.*)?$/.test(d))d=LVRAW;return d.replace(/live\.json(\?.*)?$/,'');};
async function rawJson(path,ms){const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),ms||8000);try{const r=await fetch(liveRaw()+path+(path.includes('?')?'&':'?')+'t='+Math.floor(Date.now()/600000),{cache:'no-store',signal:ac.signal});if(!r.ok)throw new Error('HTTP '+r.status);return JSON.parse((await r.text()).replace(/^﻿/,''));}finally{clearTimeout(tm);}}

/* ── A1 공항 기상: 수집기가 15분마다 받는 aviationweather.gov(NOAA) METAR · TAF ── */
const WX={d:null,at:0,busy:0,err:'',h:{}};let WX_A2I=null;
function wxIcao(iata){if(!WX_A2I){WX_A2I={};(GEO.apt||'').split('\n').forEach(l=>{const f=l.split('\t');if(f[0]&&f[1]&&!WX_A2I[f[0]])WX_A2I[f[0]]=f[1];});}return WX_A2I[iata]||'';}
async function wxLoad(force){if(WX.busy)return WX.p;if(!force&&WX.d&&Date.now()-WX.at<10*60e3)return;WX.busy=1;
  WX.p=(async()=>{try{WX.d=await rawJson('wx/latest.json');WX.at=Date.now();WX.err='';}catch(e){WX.err=String(e.message||e);}finally{WX.busy=0;}})();return WX.p;}
const wxVisM=v=>{if(v==null||v==='')return null;const s=String(v);if(s.endsWith('+'))return 10000;const n=parseFloat(s);return isFinite(n)?Math.round(n*1609):null;};
const wxCeil=cl=>{let c=null;for(const [cv,b] of cl||[])if(/BKN|OVC|OVX|VV/.test(cv||'')&&b!=null&&(c==null||b<c))c=b;return c;};
/* 위험 판정(설정의 기준값): 2 = 운항 위험, 1 = 주의. 바람 kt · 시정 m · 운고 ft */
const WXT0={ws2:30,wg2:40,ws1:20,wg1:30,vis2:800,vis1:2400,cl2:200,cl1:500};
function wxT(){return Object.assign({},WXT0,(DB.cfg&&DB.cfg.wxT)||{});}
function wxEval(x){const T=wxT(),why=[];let lv=0;const up=(v,t)=>{if(v>lv)lv=v;why.push(t);};if(!x)return {lv,why};
  const ws=x.ws||0,wg=x.wg||0;if(ws>=T.ws2||wg>=T.wg2)up(2,`강풍 ${ws}${wg?'G'+wg:''}kt`);else if(ws>=T.ws1||wg>=T.wg1)up(1,`바람 ${ws}${wg?'G'+wg:''}kt`);
  const v=wxVisM(x.vis);if(v!=null&&v<T.vis2)up(2,`저시정 ${v}m`);else if(v!=null&&v<T.vis1)up(1,`시정 ${v}m`);
  const c=wxCeil(x.cl);if(c!=null&&c<T.cl2)up(2,`낮은 구름 ${c}ft`);else if(c!=null&&c<T.cl1)up(1,`구름 ${c}ft`);
  const w=String(x.wx||'');if(/TS/.test(w))up(2,'뇌우');if(/FZ(RA|DZ|FG)|GR|\+SN|BLSN/.test(w))up(2,'결빙 · 폭설');else if(/SN/.test(w))up(1,'눈');if(/\+RA/.test(w))up(1,'강한 비');if(/VA/.test(w))up(2,'화산재');
  if(SDL.lang==='en'){
    const name={'강풍':'Strong wind','바람':'Wind','저시정':'Low visibility','시정':'Visibility',
      '낮은 구름':'Low ceiling','구름':'Ceiling','뇌우':'Thunderstorm','결빙 · 폭설':'Icing or heavy snow',
      '눈':'Snow','강한 비':'Heavy rain','화산재':'Volcanic ash'};
    return {lv,why:why.map(s=>s.replace(/^[^0-9]+/,m=>(name[m.trim()]||m.trim())+(m.endsWith(' ')?' ':'')))};
  }
  return {lv,why};}
/* 공항 하나: 지금(METAR) + 앞으로 12시간(TAF, 가능성 PROB는 한 단계 낮춤) */
function wxAp(iata){const ic=wxIcao(iata);if(!ic||!WX.d)return null;const m=WX.d.metar&&WX.d.metar[ic],f=WX.d.taf&&WX.d.taf[ic];if(!m&&!f)return null;
  const now=wxEval(m),t=Date.now()/1000;let fc={lv:0,why:[],at:null};
  if(f)for(const x of f.fc||[]){if(x.b<t||x.a>t+12*3600)continue;const e=wxEval(x);let lv=e.lv;if(x.p||x.ch==='PROB')lv=Math.max(0,lv-1);if(lv>fc.lv||(lv&&lv===fc.lv&&!fc.at))fc={lv,why:e.why,at:Math.max(x.a,t)};}
  return {ap:iata,ic,m,f,now,fc,lv:Math.max(now.lv,fc.lv)};}
const wxHm=(sec,ap)=>{const mi=Math.floor(sec/60);return hm(mi,sOff(ap,mi)).replace(/^(\d\d)(\d\d)$/,'$1:$2');};
function wxAps(st){const t=dnum(today()),s=new Set();if(st)s.add(st);else genLegs((t-1)*1440,(t+2)*1440).forEach(l=>{if(!l.cnl){s.add(l.from);s.add(l.to);}});return [...s].map(wxAp).filter(Boolean).sort((a,b)=>b.lv-a.lv||a.ap.localeCompare(b.ap));}
const WXLV=['정상','주의','위험'];
function wxLine(w){const m=w.m,why=[...w.now.why];return `${m?`${m.cat||''} ${m.wd!=null?String(m.wd).padStart(3,'0'):'VRB'}${String(m.ws||0).padStart(2,'0')}${m.wg?'G'+m.wg:''}KT`:tL('METAR 없음','No METAR')}${why.length?' · '+why.join(', '):''}${w.fc.lv?` · ${tL('예보','Forecast')} ${w.fc.at?wxHm(w.fc.at,w.ap)+'~ ':''}${w.fc.why.join(', ')}`:''}`;}
/* 지점 현황 기상 칸 */
function wxStnBox(st){const el=$('stWx');if(!el)return;if(!WX.d){el.innerHTML=WX.err?`<p class="msg">${tL('공항 기상을 받지 못했습니다. 인터넷 연결을 확인하세요.','Airport weather could not be loaded. Check your internet connection.')} <button class="btn sm" id="wxRe">${tL('다시 받기','Try again')}</button></p>`:'';const re=$('wxRe');if(re)re.addEventListener('click',()=>{re.disabled=true;wxLoad(true).then(()=>wxStnBox($('stSel').value));});if(!WX.d&&!WX.busy&&!WX.err)wxLoad().then(()=>{if(!$('pStn').hidden)wxStnBox($('stSel').value);});return;}
  const w=wxAp(st);if(!w){el.innerHTML=`<p class="msg">${tL(`공항 기상: ${esc(st)}의 METAR · TAF가 수집 목록에 없습니다.`,`Airport weather: METAR and TAF for ${esc(st)} are not in the collection list.`)}</p>`;return;}
  el.innerHTML=`<div class="wxbox lv${w.lv}"><div class="wxh"><b>${esc(st)} ${tL('공항 기상','airport weather')}</b> <span class="wxb lv${w.lv}">${WXLV[w.lv]}</span> <span class="msg">${esc(wxLine(w))}</span></div>${w.m?`<div class="wxraw mono">${esc(w.m.raw)}</div>`:''}${w.f?`<details class="wxtaf"><summary>TAF(예보) 원문</summary><div class="mono">${esc(w.f.raw)}</div></details>`:''}<div class="msg">${tL(`출처 aviationweather.gov(NOAA) · ${esc(WX.d.upd)} 수집 · 판정 기준은 「설정 → 점검 기준」 · 운항 판단은 운항관리 · 기장 판단이 우선입니다.`,`Source: aviationweather.gov (NOAA) · collected ${esc(WX.d.upd)} · thresholds are set under Settings → Check criteria · dispatch and the captain's judgment take precedence for operational decisions.`)}</div></div>`;}
/* 지연 코드 입력 칸: 출발 공항의 계획 출발 전후 METAR(최대 3개) → 비고에 추가 */
async function wxDcFill(l){const box=$('stDcWx');if(!box||!l)return;const ic=wxIcao(l.from);if(!ic){box.textContent='';return;}
  const t=l.dep0*60,d=new Date(t*1000).toISOString().slice(0,10);try{if(!WX.h[d])WX.h[d]=await rawJson('wx/h/'+d+'.json');}catch(e){box.textContent='';return;}
  const o=(WX.h[d]||{})[ic]||{},ks=Object.keys(o).map(Number).filter(x=>Math.abs(x-t)<=90*60).sort((a,b)=>Math.abs(a-t)-Math.abs(b-t)).slice(0,3).sort();
  if(!ks.length){box.textContent='';return;}const txt=ks.map(k=>o[k]).join(' / ');
  box.innerHTML=`<span class="msg">계획 출발 전후 ${esc(l.from)} METAR: <span class="mono">${esc(txt)}</span></span> <button class="btn sm" id="stDcWxB">비고에 추가</button>`;
  $('stDcWxB').onclick=()=>{const r=$('stDr');if(r){r.value=(r.value?r.value+' · ':'')+'METAR '+txt;r.focus();}};}

/* ── 홈 ── */
const HMCAT={nn:['노네임 마감 임박',2,'sal'],lv:['실시간 결항 · 지연',2,'ops'],wx:['기상 위험',1,'ops'],dc:['지연 코드 미입력',1,'ops'],gap:['목표 미달',1,'sal'],fc:['최종 예약률 목표 미달 예상',1,'sal'],gdl:['단체 · 인센티브 기한',1,'sal'],drop:['예약률 급락',1,'sal'],sl:['슬롯 조정 일정',1,'pln'],rt:['정기 업무 기한',1,'ops'],ql:['자격 · 출입증 만료',1,'ops'],old:['갱신 필요',0,'sal'],spa:['경쟁사 증편',0,'pln'],spd:['공급 자료 확인',0,'pln'],act:['조치 기한 경과',1,'all'],fs:['운임 조사 미입력',0,'sal'],cx:['부정기 · 전세 협의',0,'sal'],ovw:['내 입력 수정됨',0,'all'],bud:['사업계획 미달 · 초과',1,'pln'],nr:['스케줄에 없는 자사 편',1,'all']};
const HMSV=['참고','주의','긴급'],HMROLE={me:'내 업무',all:'전체',sal:'영업',ops:'운송',pln:'기획'};
const hmRoleRaw=()=>HMROLE[u().hmRole]?u().hmRole:'all';
/* 3.46.0 「내 업무」: 소속 부서로 영업 · 운송 · 기획을 고름(해당 없으면 전체) */
const hmRole=()=>{const r=hmRoleRaw();if(r!=='me')return r;if(hmArea().crew)return 'all';const d=((typeof GS!=='undefined'&&GS.on&&GS.me&&GS.me.dept)||(typeof meUser==='function'&&meUser()&&meUser().dept)||'');return /영업|지점|판매/.test(d)?'sal':/운항|공항|운송|정비|승무|통제/.test(d)?'ops':/기획|전략/.test(d)?'pln':'all';};
/* 3.138.0 홈은 사용할 수 있는 화면 기준(사장님 12/21 — 승무원 홈에 운항 · 영업 현황이 나옴): 영업 · 운송 · 기획 항목 · 현황 칸은 그 화면을 쓰는 사람에게만, 승무원은 내 근무 */
const hmArea=()=>{const c=k=>canPage(k);return {sal:c('dash')||c('entry')||c('sis'),ops:c('stn')||c('live')||c('chart'),pln:c('slot')||c('net')||c('mkt'),crew:c('crw')&&['fc','cc'].includes(window.__job||'')};};
const hmOk=c=>{if(hmCfg().off[c])return false;const A=hmArea(),r=hmRole(),g=HMCAT[c][2];if(['sal','ops','pln'].includes(g)&&!A[g])return false;if(g==='all'&&!(A.sal||A.ops||A.pln))return false;return r==='all'||g===r||g==='all'||g==='gw';};
/* 승무원: 홈의 「다음 근무」 · 「내 근무 일정(14일)」 — 확정 · 운항 완료 근무만(내 스케줄과 같은 기준) */
const HMCR={rows:null,at:0,busy:0};
async function hmCrewLoad(){if(HMCR.busy||(HMCR.rows&&Date.now()-HMCR.at<120e3))return false;HMCR.busy=1;try{const n=Date.now(),r=await gApi('GET',`crew/pairs?mine=1&from=${n-864e5}&to=${n+15*864e5}`),me=GS.me&&GS.me.id;
    HMCR.rows=r.ok?(r.rows||[]).map(x=>Object.assign({},x,{me:(x.crew||[]).find(c=>c.uid===me&&['pub','done'].includes(c.st))})).filter(x=>x.me&&x.e>n).sort((a,b)=>a.s-b.s):[];HMCR.at=Date.now();return true;}catch(e){HMCR.rows=[];return false;}finally{HMCR.busy=0;}}
const hmCrewNext=()=>(HMCR.rows||[])[0]||null;
function hmCrewBox(){const L=(HMCR.rows||[]).slice(0,8);return `<div class="hmbox"><h4>내 근무 일정 <span class="msg">확정 근무 · 14일</span> <button class="btn sm" data-hk="crw">내 스케줄</button></h4>${HMCR.rows==null?'<p class="msg">불러오는 중…</p>':L.length?L.map(x=>`<div class="hmr"><span class="mono">${esc(cwDay(x.s))} ${esc(cwHm(x.s))}</span> <b class="mono">${esc(x.code||'')}</b> <span class="msg">${esc(x.note||'')}</span></div>`).join(''):'<p class="msg">앞으로 14일 안의 확정 근무가 없습니다.</p>'}</div>`;}
function hmItems(T,W){const I=[],fl=l=>`<b class="mono">${esc(l.fn)}</b> <span class="mono">${l.from}–${l.to}</span> ${l.date.slice(5)}`,D=d=>d===0?'오늘':'D-'+d;
  const bt=(a,t)=>`<button class="btn sm" ${a}>${t}</button>`,add=(c,t,b,sv,k)=>{if(hmOk(c))I.push({c,sv:sv!=null?sv:hmSvOf(c),t,b,k:k||'',ak:typeof actKey==='function'?actKey(c,t,b):''});};
  (T.nn||[]).forEach(x=>add('nn',`${fl(x.l)} · 노네임 ${x.s}석 · ${esc(x.nm)} · ${D(x.d)}`,bt(`data-tg="${esc(x.l.id)}"`,'블록 창'),null,x.l.date));
  (T.lv||[]).filter(y=>y.l.date>=today()&&y.l.dep0<=Date.now()/60000+12*60&&(!y.o||y.o.st==='CNL'||y.o.st==='DIV'||y.o.atd==null||y.im)).forEach(y=>add('lv',`${fl(y.l)} · ${[y.o&&y.o.st==='CNL'?'결항':y.o&&y.o.st==='DIV'?'회항':y.d>=30?'지연 +'+y.d+'분':'',y.im?'연결 지연 예상 +'+y.im.d+'분':''].filter(Boolean).join(' · ')}`,bt(`data-tv="${esc(y.l.id)}"`,'바차트'),null,y.l.date));
  (W||[]).filter(w=>w.lv).forEach(w=>add('wx',`<b class="mono">${esc(w.ap)}</b> ${WXLV[w.lv]} · ${esc((w.now.why.concat(w.fc.lv?['예보 '+(w.fc.at?wxHm(w.fc.at,w.ap)+'~ ':'')+w.fc.why.join(', ')]:[])).join(' · '))}`,bt(`data-hwx="${esc(w.ap)}"`,'지점 현황'),w.lv===2?2:1));
  (T.dc||[]).forEach(y=>add('dc',`${fl(y.l)} · 지연 +${y.d}분 · 지연 코드 미입력`,bt(`data-tdc="${esc(y.l.id)}" data-tdcs="${esc(y.l.from)}" data-tdcd="${y.ld}"`,'입력'),y.d>=60?2:1,y.ld));
  (T.gap||[]).forEach(x=>add('gap',`${fl(x.l)} · 예약률 ${Math.round(x.lf)}%(목표 ${Math.round(x.tg)}%, ${Math.round(x.gp)}%p)`,bt(`data-te="${esc(x.l.id)}"`,'입력'),null,x.l.date));
  (T.fc||[]).forEach(f=>add('fc',`${fl(f.l)} · 현재 ${Math.round(f.lf)}% → 예상 최종 ${Math.round(f.fc)}%(목표 ${Math.round(f.tg)}%, ${Math.round(f.fc-f.tg)}%p) · D-${f.x}`,bt(`data-te="${esc(f.l.id)}"`,'입력'),null,f.l.date));
  (T.gdl||[]).forEach(y=>add('gdl',`${GTY[y.g.ty]} 「${esc(y.g.nm)}」 ${esc(y.g.fn)} ${y.g.f.slice(5)} · ${y.d.nm} ${y.d.d.slice(5)} ${y.d.dd<0?(-y.d.dd)+'일 경과':y.d.dd===0?'오늘':'D-'+y.d.dd}`,bt(`data-tgp="${esc(y.g.id)}"`,'단체 관리'),y.d.dd<0?2:1,y.d.d));
  (T.drop||[]).forEach(x=>add('drop',`${fl(x.l)} · 예약 ${x.a} → ${x.b}(${x.dd.toFixed(1)}%p, ${x.pk.slice(5)} → ${x.k.slice(5)})`,bt(`data-te="${esc(x.l.id)}"`,'입력'),null,x.l.date));
  (T.sl||[]).forEach(y=>add('sl',`${esc(y.sn)} ${SLT_CALN[y.k]} · ${y.date} · ${D(y.d)}`,bt(`data-tsl="${esc(y.sn)}"`,'슬롯 관리'),y.d<=7?2:1,y.date));
  (T.rt||[]).forEach(y=>add('rt',`${y.t}${y.x.t.who?' · 담당 '+esc(y.x.t.who):''}`,bt(`data-trt="${esc(y.x.t.stn==='*'?'':y.x.t.stn)}"`,'정기 업무'),y.sv,y.x.date));
  (T.ql||[]).forEach(y=>add('ql',`<b class="mono">${esc(y.stn)}</b> ${esc(y.what)} 만료 ${y.n}명(${esc(y.names.slice(0,3).join(', '))}${y.n>3?' 외':''}) · ${y.date.slice(5)} · ${y.dd<0?(-y.dd)+'일 지남':y.dd===0?'오늘':'D-'+y.dd}`,bt(`data-tql="${esc(y.stn)}"`,'직원 정보'),y.dd<0?2:1,y.date));
  (T.old||[]).forEach(x=>add('old',`${fl(x.l)} · 마지막 입력 ${x.age}일 전(${esc(x.by||'이름 없음')})`,bt(`data-te="${esc(x.l.id)}"`,'입력'),null,x.l.date));
  (T.spa||[]).forEach(y=>add('spa',`<span class="mono">${esc(y.rk)}</span> ${tL(`${esc(msupAlN(y.al))} ${y.typ} · 주 ${y.wp} → ${y.wc}편(+${y.d})`,`${esc(i18nMsgL(msupAlN(y.al)))} ${({'증편':'more flights','신규':'new route'})[y.typ]||i18nMsgL(y.typ)} · weekly ${y.wp} → ${y.wc} flights (+${y.d})`)}`,bt(`data-tsp="${esc(y.rk)}"`,'공급 동향')));
  (typeof msupDataAlerts==='function'&&canPage('sup')?msupDataAlerts():[]).forEach(y=>add('spd',y.t,bt('data-tspd="1"',y.k==='month'?'자료 대조':'공급 동향'),y.sv));
  if(typeof DB.act==='object')Object.values(DB.act||{}).filter(r=>r&&!r.del&&r.st!=='d'&&r.st!=='h'&&r.due&&r.due<today()).forEach(r=>{if(hmOk('act'))I.push({c:'act',sv:1,t:`${esc(r.txt||'')} · ${esc(r.what||'조치')} · 담당 ${esc(r.who||'미정')} · 기한 ${r.due.slice(5)}`,b:`<button class="btn sm" data-hact="${esc(r.k)}">조치 열기</button>`,k:r.due,ak:''});});
  (T.fs||[]).forEach(y=>add('fs',`운임 조사 <span class="mono">${esc(y.r.fr)}–${esc(y.r.to)}</span> · ${y.done} / ${y.tot}칸 입력`,bt('data-tfs="1"','운임 조사')));
  (T.cx||[]).forEach(y=>{const x=y.x;add('cx',`${KIND[x.kind]} <b class="mono">${esc(x.fn)}</b> <span class="mono">${x.fr}–${x.to}</span> ${x.ef.slice(5)}${x.et!==x.ef?' ~ '+x.et.slice(5):''} · ${esc(x.cn||'계약처 미정')} · ${D(y.d)}`,bt(`data-ts="${x.id}"`,'스케줄'),null,x.ef);});
  if((DB.schCx||[]).length){const X=DB.schCx,dw=s=>s==='1234567'?'매일':[...s].map(c=>'월화수목금토일'[c-1]).join('');add('nr',`기본 스케줄 갱신(3.29.4) 보류 ${X.length}건 — 직접 수정한 편과 요일 · 기간이 겹쳐 더하지 않음: ${X.slice(0,3).map(x=>`<b class="mono">${esc(x.fn)}</b> ${esc(x.fr)}–${esc(x.to)} ${dw(String(x.dow))} ${hm(x.dep,sOff(x.fr,dnum(x.ef)*1440+x.dep)).replace(/(\d\d)(\d\d)/,'$1:$2')} · ${esc(x.ef)}~`).join(', ')}${X.length>3?' 외':''}. 스케줄에서 맞게 수정한 뒤 「확인함」`,bt('data-tsch="1"','스케줄')+bt('data-tschx="1"','확인함'),1);}
  if(lvMode()&&typeof lvMissGroups==='function'&&lvCfg().src!=='demo'){const G=lvMissGroups(),rg=G.filter(g=>!g.chg);G.filter(g=>!g.chg).slice(0,4).forEach(g=>add('nr',`<b class="mono">${esc(g.fn)}</b> ${esc(g.fr)}–${esc(g.to)} · 실시간 수집에만 있음(${g.dl.map(d=>d.slice(5)).join(', ')}) — 신규 취항 · 시각 변경이면 스케줄에 입력해 주세요`,bt('data-tnr="1"','스케줄에 추가'),null,g.dl[0]));if(rg.length>4)add('nr',`그 밖에 ${rg.length-4}개 노선`,bt('data-tnr="1"','목록'),0,rg[4].dl[0]);}
  (typeof mgBudAlerts==='function'?mgBudAlerts():[]).forEach(y=>add('bud',`<b>${esc(y.u.nm)}</b>${SDL.lang==='en'?` · ${y.ym} (closed) · ${y.k==='r'?'Revenue below target':y.k==='c'?'Over budget':'Unbudgeted expense'} ${y.k==='nb'?'':trSgn(y.p,0)+'% '}(${mgMil(y.d)} million KRW)${y.u.smp?' (sample)':''}`:`${y.u.kd?' '+esc(y.u.kd):''} · ${+y.ym.slice(5)}월(마감) ${y.k==='r'?`매출 목표 미달 ${trSgn(y.p,0)}%(${mgMil(y.d)}백만 원)`:y.k==='c'?`비용 예산 초과 ${trSgn(y.p,0)}%(+${mgMil(y.d)}백만 원)`:`예산 없는 비용 집행 ${mgMil(y.d)}백만 원`}${y.u.smp?' (예시)':''}`}`,bt(`data-tbud="${y.ym}" data-tbu="${esc(y.u.id)}"`,'계획 대비'),y.k==='nb'||Math.abs(y.p)>=2*mgCfg().th?2:null,y.ym));
  (T.ovw||[]).forEach(o=>{const p=o.k.split('|');add('ovw',`<b class="mono">${esc(p[0])}</b> ${p[1].slice(5)} 입력을 ${esc(o.by)} 님이 수정`,bt(`data-oh="${esc(o.k)}"`,'이력'));});
  if(typeof hxItems==='function')hxItems().forEach(x=>{if(hmOk(x.c))I.push(x);});
  return I.sort((a,b)=>b.sv-a.sv||(a.k||'9').localeCompare(b.k||'9'));}
function hmKpi(st,T,W){const t0=today(),d0=dnum(t0),L=genLegs((d0-1)*1440,(d0+15)*1440).filter(l=>!l.cnl&&l.kind!=='F'&&(!st||l.from===st||l.to===st)),LT=L.filter(l=>l.date===t0);
  let ot='–',ots='실시간 자료를 켜면 계산',dl='–',dls='';
  if(lvMode()&&LV.upd){const R=lvRows().filter(r=>r.l.date===t0&&(!st||r.l.from===st||r.l.to===st)),dep=R.filter(r=>r.o&&r.o.atd!=null);
    ot=dep.length?Math.round(dep.filter(r=>r.d<otpMin()).length/dep.length*100)+'%':'–';ots=dep.length?`출발 ${dep.length}편 기준`:'아직 출발한 편 없음';dl=`${R.filter(r=>r.d>=otpMin()).length} · ${R.filter(r=>r.o&&r.o.st==='CNL').length}`;dls='15분 이상 지연 · 결항';}
  const A=aggV(dashAgg(L.filter(l=>l.date>=t0&&dnum(l.date)-d0<14),()=>'a').tot),wr=(W||[]).filter(w=>w.lv),it=hmItems(T,W);
  const sl=typeof salesLast==='function'?salesLast():{u:0},src={stn:'스케줄 기준',ot:lvMode()&&LV.upd?'실시간 '+tsTxt(LV.upd).slice(6):'실시간 꺼짐',lf:sl.u?'예약 입력 '+tsTxt(sl.u):DB.ui.sample?'예시 값':'입력 없음',wx:WX.d?tL('기상 '+(WX.d.upd||'').slice(11)+' 수집','Weather '+(WX.d.upd||'').slice(11)):''};
  const K=[['오늘 운항',LT.length+'편',st?st+' 출발 · 도착':'전체 공항','stn',src.stn,'운항 편'],['출발 정시율',ot,ots,'stn',src.ot,'출발 정시율'],['지연 · 결항',dl,dls,'live',src.ot,''],
    ['14일 예약률',A.lf!=null?Math.round(A.lf)+'%':'–',A.tgd!=null?`목표 ${A.tgd>=0?'+':'−'}${Math.abs(Math.round(A.tgd))}%p`:'목표 미입력','dash',src.lf,'예약률'],
    ['기상 위험',wr.length?wr.slice(0,3).map(w=>w.ap).join(' · '):WX.d?'없음':'–',WX.d?`${wr.filter(w=>w.lv===2).length}곳 위험 · ${wr.filter(w=>w.lv===1).length}곳 주의`:WX.err?'기상 자료 없음':'불러오는 중','wx',src.wx,''],
    ...(typeof hxNum==='function'&&hxNum()?[['결재 · 계약',hxNum().n+'건',`결재 ${hxNum().a} · 계약 ${hxNum().c}`,'gw','','']]:[]),
    ...(typeof HC!=='undefined'&&HC.d?(T0=>[['재직 인원',num(T0.on)+'명',`휴직 ${num(T0.leave)} · 입사 예정 ${num(T0.pre)} · 계약 만료 90일 ${num(T0.ex)}`,'hc','인사 '+HC.d.today.slice(5)+' 기준','']])(hcTot()):[]),
    ['처리할 일',it.length+'건',`긴급 ${it.filter(x=>x.sv===2).length} · 주의 ${it.filter(x=>x.sv===1).length}`,'list','','']];
  {const Ar=hmArea(),KA={stn:'ops',live:'ops',wx:'ops',dash:'sal'};for(let i=K.length-1;i>=0;i--)if(KA[K[i][3]]&&!Ar[KA[K[i][3]]])K.splice(i,1);
    if(Ar.crew){const x=hmCrewNext();K.unshift(['다음 근무',x?x.code||'근무':HMCR.rows?'없음':'…',x?`${cwDay(x.s)} ${cwHm(x.s)} 시작`:'앞으로 14일','crw','','']);}}
  $('hmKpi').innerHTML=K.map(k=>`<button class="hmk ${k[3]==='wx'&&wr.some(w=>w.lv===2)?'w2':k[3]==='wx'&&wr.length?'w1':''}" data-hk="${k[3]}"${k[5]&&typeof kdTip==='function'?` title="${esc(kdTip(k[5]))}"`:''}><span>${k[0]}</span><b>${esc(k[1])}</b><small>${esc(k[2])}</small>${k[4]?`<i class="hmsrc">${esc(k[4])}</i>`:''}</button>`).join('');return it;}
function hmSide(st,T,W){const t0=today(),now=Math.floor(Date.now()/60000),S=[];
  const nx=genLegs(now-60,now+240).filter(l=>!l.cnl&&l.kind!=='F'&&l.dep0>=now-5&&l.dep0<=now+180&&(!st||l.from===st)).sort((a,b)=>a.dep0-b.dep0).slice(0,6);
  const Ar=hmArea();
  if(Ar.ops)S.push(`<div class="hmbox"><h4>다음 3시간 출발 <span class="msg">현지 시각</span></h4>${nx.length?nx.map(l=>{const o=lvMode()&&LV.recs[l.id],d=o?lvDelay(o):0;return `<div class="hmr"><span class="mono">${hm(l.dep0,sOff(l.from,l.dep0)).replace(/^(\d\d)(\d\d)$/,'$1:$2')}</span> <b class="mono">${esc(l.fn)}</b> <span class="mono">${l.from}–${l.to}</span> <span class="${o&&o.st==='CNL'||d>=otpMin()?'ngc':'msg'}">${o&&o.st==='CNL'?'결항':d>=otpMin()?'지연 +'+d+'분':o?(LVS[o.st]||'예정'):''}</span></div>`;}).join(''):'<p class="msg">3시간 안에 출발하는 편이 없습니다.</p>'}</div>`);
  const ev=[...(T.sl||[]).map(y=>[y.date,`${y.sn} ${SLT_CALN[y.k]}`]),...(T.cx||[]).map(y=>[y.x.ef,`${KIND[y.x.kind]} ${y.x.fn} 첫 운항`])].sort((a,b)=>a[0].localeCompare(b[0])).slice(0,4);
  const ev2=[...(typeof hxEvents==='function'?hxEvents():[]),...ev].sort((a,b)=>a[0].localeCompare(b[0])||(b[2]||0)-(a[2]||0)).slice(0,6);
  S.unshift(`<div class="hmbox hxcal"><h4>오늘 · 다가오는 일정${typeof hxOn==='function'&&hxOn()?(canPage('cal')?' <button class="btn sm" data-hx="cal">달력</button>':'')+' <button class="btn sm" data-hx="res">자원 예약</button>':''}</h4>${ev2.length?ev2.map(e=>`<div class="hmr"><span class="mono${e[0]===t0?' hxtoday':''}">${e[0]===t0?'오늘':e[0].slice(5)}</span> ${esc(e[1])}</div>`).join(''):'<p class="msg">30일 안의 일정이 없습니다.</p>'}</div>`);
  if(typeof hxSideBoxes==='function'){const hb=hxSideBoxes();if(hb)S.splice(1,0,hb);}
  if(Ar.crew)S.unshift(hmCrewBox());   // 3.138.0 승무원: 내 근무 일정을 맨 위
  const dm=typeof demSummary==='function'?demSummary():null,sp=(T.spa||[]).length;
  if(Ar.sal||Ar.pln)S.push(`<div class="hmbox"><h4>시장 · 수요</h4>${dm?`<div class="hmr">${esc(dm)}</div>`:''}<div class="hmr">경쟁사 증편 · 신규(자사 노선, 최근 7일) ${sp}건</div><div class="hmr"><button class="btn sm" data-hk="dem">수요 지표 보기</button></div></div>`);
  const ws=(W||[]).slice(0,6);
  if(Ar.ops)S.push(`<div class="hmbox"><h4>공항 기상 <span class="msg">${WX.d?esc(WX.d.upd.slice(11))+' 수집':''}</span></h4>${ws.length?ws.map(w=>`<div class="hmr"><span class="wxb lv${w.lv}">${WXLV[w.lv]}</span> <b class="mono">${esc(w.ap)}</b> <span class="msg">${esc(wxLine(w))}</span></div>`).join(''):`<p class="msg">${WX.err?'기상 자료를 받지 못했습니다.':WX.d?'운항 공항의 기상 자료가 없습니다.':'불러오는 중'}</p>`}</div>`);
  if(typeof dsrcHTML==='function'&&(Ar.ops||Ar.sal))S.push(dsrcHTML(false));
  $('hmSide').innerHTML=S.join('');}
function renderTodo(){if(typeof hcLoad==='function')hcLoad().then(ch=>{if(ch&&!$('pTodo').hidden)renderTodo();});if(canPage('sup')&&typeof MSUP!=='undefined'&&!MSUP.idx&&!MSUP.busy&&!MSUP.err)msupLoad(false).then(()=>{if(!$('pTodo').hidden&&MSUP.idx)renderTodo();else todoBadge();});
  if(!WX.d&&!WX.busy&&!WX.err)wxLoad().then(()=>{if(!$('pTodo').hidden)renderTodo();});
  if(typeof demLoad==='function')demLoad().then(ch=>{if(ch&&!$('pTodo').hidden)renderTodo();});
  const sel=$('tdStn');if(!sel.options.length||sel.dataset.n!==String(Object.keys(DB.stn).length)){sel.innerHTML=$('enStn').innerHTML;sel.dataset.n=String(Object.keys(DB.stn).length);}
  sel.value=todoStnDef();$('tdFirst').checked=homePg()==='todo';const st=sel.value,T=todoCalc(st),t0=today();todoBadge(T);
  $('hmRole').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===hmRoleRaw())));
  {const A=hmArea(),n=['sal','ops','pln'].filter(k=>A[k]).length;$('hmRole').querySelectorAll('button').forEach(b=>{if(['sal','ops','pln'].includes(b.dataset.v))b.hidden=!A[b.dataset.v];});$('hmRole').hidden=n<2;
    const sw=$('tdStn').closest('label');if(sw)sw.hidden=!(A.ops||A.sal);const bf=$('hmBrief');if(bf)bf.hidden=!(A.ops||A.sal);
    if(A.crew&&!HMCR.busy&&(!HMCR.rows||Date.now()-HMCR.at>120e3))hmCrewLoad().then(ch=>{if(ch&&!$('pTodo').hidden)renderTodo();});}
  const W=WX.d?wxAps(st):[],it=hmKpi(st,T,W);
  {const A=hmArea(),geo=A.ops||A.sal;$('tdDate').textContent=`${t0} (${DOWK[isoDow(dnum(t0))]})${geo?' · '+(st?st+' 노선':'전체 공항'):''}${geo&&hmRoleRaw()!=='all'&&!$('hmRole').hidden?' · '+HMROLE[hmRoleRaw()]+' 보기':''}`;}
  if(typeof hxOn==='function'&&hxOn()&&!HX.busy&&(!HX.gw||Date.now()-HX.at>30e3))hxLoad();
  const hxG=c=>{const g=HMCAT[c][2];return g==='gw'?'gw':g;},fN=k=>k==='all'?it.length:it.filter(x=>hxG(x.c)===k).length,itF=HX.f==='all'?it:it.filter(x=>hxG(x.c)===HX.f);
  if(typeof hxCover==='function')hxCover(it.length);
  const N=8,all=td.more.all,sh=all?itF:itF.slice(0,N),zero=Object.keys(HMCAT).filter(c=>hmOk(c)&&!it.some(x=>x.c===c)&&(c!=='wx'||WX.d)&&(c!=='sl'||canPage('slot'))&&(c!=='spa'||canPage('sup'))&&(c!=='spd'||canPage('sup'))&&(c!=='fs'||canPage('fare'))&&(!['lv','dc'].includes(c)||lvMode())&&(c!=='rt'||(canPage('rtk')&&rtkAll('').length>0))&&(c!=='bud'||(canPage('bud')&&canRev()&&mgHasBud()))&&(c!=='nr'||(lvMode()&&lvCfg().src!=='demo'))&&(HMCAT[c][2]!=='gw'||(typeof HX!=='undefined'&&!!HX.gw))&&(c!=='ql'||(canPage('sft')&&sfAll('emp|').some(e=>(e.sx&&Object.keys(e.sx).length)||e.ps))));
  $('tdGrid').innerHTML=`<div class="hmhd"><h3>처리할 일 <span class="tcn">${it.length}</span></h3><div class="hxfc">${Object.keys(HXF).filter(k=>k==='all'||fN(k)).map(k=>`<button class="hxchip" data-hx="f" data-v="${k}" aria-pressed="${HX.f===k}">${HXF[k]} ${fN(k)}</button>`).join('')}</div>${itF.length>N?`<button class="btn sm" data-more="all">${all?'접기':`나머지 ${itF.length-N}건`}</button>`:''}</div>`
    +(sh.length?sh.map(x=>`<div class="hmi"><span class="hmsv s${x.sv}">${HMSV[x.sv]}</span><span class="hmc">${HMCAT[x.c][0]}</span><span class="hmt">${x.t}${typeof actChip==='function'?actChip(x.ak):''}</span><span class="hma">${x.b}${x.ak&&typeof actBtn==='function'?actBtn(x):''}</span></div>`).join(''):'<p class="msg hmok">확인할 항목이 없습니다.</p>')
    +(zero.length?`<div class="hmz"><span class="msg">이상 없음</span>${zero.map(c=>`<span class="hmzc">${HMCAT[c][0]}</span>`).join('')}</div>`:'')
    +(T.none&&hmOk('old')?`<div class="hmz"><span class="msg">14일 이내 출발 편 중 예약 미입력 ${T.none.toLocaleString()}편</span> <button class="btn sm" id="tdNone">입력 현황 조회</button></div>`:'');
  if(typeof actPanel==='function'){const ap=$('hmAct');if(ap)ap.innerHTML=actPanel();}
  hmSide(st,T,W);$('tdMsg').textContent='';if(typeof hmdAfter==='function')hmdAfter(st);}
function hmWire(){wxCfgWire();$('hmRole').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;u().hmRole=b.dataset.v;dirty();renderTodo();});
  $('pTodo').addEventListener('click',e=>{const b=e.target.closest('[data-hk],[data-hwx]');if(!b)return;const k=b.dataset.hk;
    if(b.dataset.hwx){go('stn');if(DB.stn[b.dataset.hwx]){$('stSel').value=b.dataset.hwx;renderStn();}return;}
    if(k==='list'){$('tdGrid').scrollIntoView({block:'start',behavior:'smooth'});return;}
    if(k==='hc'){if(typeof canPage==='function'&&canPage('hrm')){go('hrm');}else noticeMsg('인사 관리 화면을 사용할 수 없는 계정입니다.',1);return;}   /* 3.83.0 D4 */
    if(k==='wx'){const w=(WX.d?wxAps($('tdStn').value):[]).find(x=>x.lv)||null;go('stn');if(w&&DB.stn[w.ap]){$('stSel').value=w.ap;renderStn();}return;}
    if(k==='dem'){MK.demOpen=1;go('mkt');setTimeout(()=>{const c=$('mkDem');if(c)c.scrollIntoView({block:'start'});},600);return;}
    if(k==='crw'){if(canPage('crw')){if(typeof CW!=='undefined')CW.view='my';go('crw');}return;}
    if(k==='dash'){go('dash');return;}if(k==='gw'){GW.box='apv';go('wk');return;}if(k==='stn'){const st=$('tdStn').value;go('stn');if(st&&DB.stn[st]){$('stSel').value=st;renderStn();}return;}if(k==='live'){go('live');return;}});
  $('hmBrief').addEventListener('click',()=>brfOpen());$('brfClose').onclick=brfClose;$('brfCopy').onclick=async()=>{const ok=await clip(BRF.txt);$('brfMsg').textContent=ok===false?'이 화면에서는 복사할 수 없습니다.':'복사했습니다. 메일 · 메신저에 붙여넣으세요.';};
  $('brfPrint').onclick=()=>{const w=window.open('','_blank');if(!w){$('brfMsg').textContent='팝업이 막혀 인쇄 창을 열지 못했습니다.';return;}w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${tL('아침 브리핑','Morning briefing')}</title><style>body{font-family:'IBM Plex Sans KR',sans-serif;margin:16mm;font-size:12pt;line-height:1.7;color:#111}h1{font-size:16pt;margin:0 0 4px}.s{color:#555;font-size:10pt;margin-bottom:10px}h2{font-size:12.5pt;margin:12px 0 2px;border-bottom:1px solid #ccc}ul{margin:2px 0 0 18px;padding:0}footer{margin-top:14px;font-size:9pt;color:#666}</style></head><body>${$('brfBody').innerHTML}<footer>Liberaura · © ac-note.com</footer></body></html>`);w.document.close();w.focus();setTimeout(()=>w.print(),300);};}

/* ── A2 아침 브리핑: 오늘 운항 · 어제 실적 · 기상 · 판매 · 시장 · 일정 · 확인 필요를 개조식 한 장으로 ── */
const BRF={txt:''};
function brfBuild(){const st=$('tdStn').value,t0=today(),d0=dnum(t0),y0=dstr(d0-1),T=todoCalc(st),W=WX.d?wxAps(st):[],it=hmItems(T,W),f=x=>x.toLocaleString();
  const L=genLegs((d0-2)*1440,(d0+15)*1440).filter(l=>!l.cnl&&l.kind!=='F'&&(!st||l.from===st||l.to===st)),LT=L.filter(l=>l.date===t0).sort((a,b)=>a.dep0-b.dep0),S=[];
  const SN={'오늘 운항':'Flights today','어제 실적':'Yesterday','기상':'Weather','판매':'Sales','경쟁 · 시장':'Competition · Market','일정':'Schedule','확인 필요':'Needs review'},SX=k=>tL(k,SN[k]||k);const t1=LT[0],dep=LT.filter(l=>!st||l.from===st).length;
  S.push(['오늘 운항',[`${tL(f(LT.length)+'편',f(LT.length)+' flights')}${st?tL(`(출발 ${dep} · 도착 ${LT.length-dep})`,` (departures ${dep} · arrivals ${LT.length-dep})`):''}${t1?`${tL(' · 첫 출발 ',' · first departure ')}${hm(t1.dep0,sOff(t1.from,t1.dep0)).replace(/^(\d\d)(\d\d)$/,'$1:$2')} ${t1.fn} ${t1.from}–${t1.to}`:''}`]]);
  if(lvMode()&&LV.upd){const R=lvRows().filter(r=>r.l.date===y0&&(!st||r.l.from===st||r.l.to===st)),dp=R.filter(r=>r.o&&r.o.atd!=null),dc=(T.dc||[]).filter(y=>y.ld===y0);
    S.push(['어제 실적',[dp.length?tL(`출발 정시율(${otL()}) ${Math.round(dp.filter(r=>r.d<otpMin()).length/dp.length*100)}% · 출발 ${dp.length}편`,`Departure on-time rate (${i18nMsgL(otL())}) ${Math.round(dp.filter(r=>r.d<otpMin()).length/dp.length*100)}% · ${dp.length} departures`):tL('어제 출발 실적 자료 없음','No departure data for yesterday'),tL(`${otpMin()}분 이상 지연 ${R.filter(r=>r.d>=otpMin()).length}편 · 결항 ${R.filter(r=>r.o&&r.o.st==='CNL').length}편 · 지연 코드 미입력 ${dc.length}편`,`Delayed ${otpMin()} min or more ${R.filter(r=>r.d>=otpMin()).length} · cancelled ${R.filter(r=>r.o&&r.o.st==='CNL').length} · without a delay code ${dc.length}`)].concat(st&&typeof stIrrList==='function'?[tL(`비정상 보고 ${stIrrList(st,y0).length}건`,`${stIrrList(st,y0).length} irregularity reports`)]:[])]);}
  const wr=W.filter(w=>w.lv);S.push(['기상',wr.length?wr.slice(0,6).map(w=>`${w.ap} ${i18nMsgL(WXLV[w.lv])} — ${i18nMsgL(wxLine(w))}`):[WX.d?tL('운항 공항 기상 위험 없음(METAR · TAF 기준)','No weather risk at operated airports (METAR · TAF)'):tL('기상 자료 없음','No weather data')]]);
  const A=aggV(dashAgg(L.filter(l=>l.date>=t0&&dnum(l.date)-d0<14),()=>'a').tot);
  S.push(['판매',[`${tL('향후 14일 예약률','14-day booking rate')} ${A.lf!=null?Math.round(A.lf)+'%':'–'}${A.tgd!=null?`${tL('(목표 대비',' (vs target')} ${A.tgd>=0?'+':'−'}${Math.abs(Math.round(A.tgd))}%p)`:''}${A.yoy!=null?`${tL(' · 전년 대비 예약',' · bookings vs last year')} ${A.yoy>=0?'+':'−'}${Math.abs(Math.round(A.yoy))}%`:''}`,tL(`목표 미달 ${(T.gap||[]).length}편 · 예약률 급락 ${(T.drop||[]).length}편 · 노네임 마감 임박 ${(T.nn||[]).length}건`,`Below target ${(T.gap||[]).length} · sharp drops ${(T.drop||[]).length} · no-name deadlines near ${(T.nn||[]).length}`)]]);
  const dm=typeof demSummary==='function'?demSummary():null;S.push(['경쟁 · 시장',[`${tL(`경쟁사 증편 · 신규 ${(T.spa||[]).length}건`,`Competitor increases and new routes: ${(T.spa||[]).length}`)}${(T.spa||[]).length?tL('',' ')+'('+T.spa.slice(0,3).map(y=>`${y.rk} ${i18nMsgL(msupAlN(y.al))} +${y.d}`).join(', ')+')':''}`].concat(dm?[i18nMsgL(dm)]:[])]);
  const ev=[...(T.sl||[]).map(y=>`${y.date} ${y.sn} ${i18nMsgL(SLT_CALN[y.k])} (D-${y.d})`),...(T.cx||[]).slice(0,3).map(y=>`${y.x.ef} ${i18nMsgL(KIND[y.x.kind])} ${y.x.fn}${tL(' 첫 운항',' first flight')}`)];if(ev.length)S.push(['일정',ev.slice(0,5)]);
  S.push(['확인 필요',[tL(`${it.length}건(긴급 ${it.filter(x=>x.sv===2).length} · 주의 ${it.filter(x=>x.sv===1).length} · 참고 ${it.filter(x=>x.sv===0).length})`,`${it.length} (urgent ${it.filter(x=>x.sv===2).length} · caution ${it.filter(x=>x.sv===1).length} · note ${it.filter(x=>x.sv===0).length})`)].concat(it.filter(x=>x.sv>0).slice(0,5).map(x=>i18nMsgL(HMCAT[x.c][0])+': '+x.t.replace(/<[^>]+>/g,'').replace(/(?:· +)+·/g,'·').split(' · ').map(y=>SDL.lang==='en'?i18nT(y)??y:y).join(' · ')))]);
  const ttl=tL(`아침 브리핑 — ${t0} (${DOWK[isoDow(d0)]})`,`Morning briefing — ${t0} (${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][isoDow(d0)-1]})`),sub=`${st?tL(st+' 노선',st+' routes'):tL('전체 공항','All airports')} · ${tL('Liberaura 자동 작성','generated by Liberaura')} ${new Date().toTimeString().slice(0,5)}`;
  BRF.txt=`${ttl}\n${sub}\n\n`+S.map((s,i)=>`${i+1}. ${SX(s[0])}\n`+s[1].map(x=>'  - '+x).join('\n')).join('\n')+'\n';
  return `<h1>${esc(ttl)}</h1><div class="s">${esc(sub)}</div>`+S.map((s,i)=>`<h2>${i+1}. ${esc(SX(s[0]))}</h2><ul>${s[1].map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`).join('');}
function brfOpen(){$('brfBody').innerHTML=brfBuild();$('brfMsg').textContent='';$('brf').hidden=false;histPush('brf');}
function brfClose(){$('brf').hidden=true;histOvOff('brf');}

/* 설정 → 공항 기상 위험 기준 */
function wxCfgFill(){const T=wxT();for(const k in WXT0){const el=$('wxT_'+k);if(el)el.value=T[k];}}
function wxCfgWire(){if(!$('wxTSave'))return;wxCfgFill();
  $('wxTSave').onclick=()=>{const o={};for(const k in WXT0){const v=+$('wxT_'+k).value;if(isFinite(v)&&v>=0)o[k]=v;}DB.cfg.wxT=o;dirty();noticeMsg('공항 기상 위험 기준을 저장했습니다.');};
  $('wxTDef').onclick=()=>{delete DB.cfg.wxT;dirty();wxCfgFill();noticeMsg('공항 기상 위험 기준을 기본값으로 되돌렸습니다.');};}
