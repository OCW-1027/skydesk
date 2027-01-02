/* ── 공급 동향(최신) — 실시간 수집 sup/날짜.json: 모든 항공사의 하루 운항 · 결항 · 기종 ──
   인천: 기종(aircraftSubtype)이 있어 기종별 좌석으로 계산, 한국공항공사 공항: 기종이 없어 시장 자료의 편당 공급석(노선 → 항공사 평균 → 189석)으로 추정 */
const MSUP={ver:0,cmp:'prev',wd:true,sm:'auto',A:{idx:null,m:{},busy:{},d:{}},days:7,from:'',to:'',sc:'intl',org:'',reg:'',grp:'',q:'',sort:'s',dir:-1,lim:40,route:null,c:{},idx:null,at:0,busy:false,err:'',rec:null,recAt:-1};
// 기종 코드(IATA) → 기본 좌석(대표 배치). 항공사마다 다를 수 있음
const MSUP_TS={'738':189,'7M8':189,'73H':189,'7M9':189,'737':149,'739':215,'73J':189,'320':180,'32N':186,'321':220,'32Q':232,'319':144,'32A':180,'32B':220,
  '332':260,'333':300,'339':290,'330':280,'359':300,'351':350,'350':310,'388':407,'380':407,'744':400,'74H':368,'748':368,'772':300,'77W':350,'773':350,'777':320,'778':350,'779':400,
  '788':242,'781':330,'78J':330,'789':280,'78X':320,'787':270,'763':240,'764':250,'E90':100,'E95':120,'E75':76,'223':130,'221':110,'AT7':70,'DH4':74,'CR9':76};
const msupBase=()=>{let d='';try{d=lvCfg().drv||'';}catch(e){}if(!/live\.json(\?.*)?$/.test(d))d=LVRAW;return d.replace(/live\.json(\?.*)?$/,'sup/');};
/* 3.30.7(S9-02): 자료 요청은 제한 시간 안에 끝냄 — 응답이 오지 않으면 취소하고 실패로 처리해 진행 상태(요청 공유 · 화면 로딩)를 풂. 기본: 목록 15초 · 하루 파일 20초 · 월 파일 45초(MSUP.tmo로 변경할 수 있음)
   반환 {ok, status, text}. 통신 실패 · 시간 초과는 예외 */
function msupFetchTx(url,kind,opt){return netTx(url,(MSUP.tmo&&MSUP.tmo[kind])||{i:15e3,d:20e3,m:45e3}[kind]||20e3,opt);}   // 3.31.0: 공통 netTx(core.js) 사용
async function msupLoad(force){if(MSUP.busy)return;const now=Date.now();if(!force&&MSUP.idx&&now-MSUP.at<15*60e3)return;MSUP.busy=true;MSUP.err='';
  try{const b=msupBase(),r=await msupFetchTx(b+'index.json?t='+Math.floor(now/600000),'i',{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);{const o=JSON.parse(r.text.replace(/^﻿/,'')),j0=((MSUP.idx&&MSUP.idx.days)||[]).join(',');MSUP.idx=o;if(((o&&o.days)||[]).join(',')!==j0){MSUP.ver++;MSUP.rec=null;MSUP.lfR=null;MSUP.ls=null;}}   // 3.30.9(S11-01): 목록 날짜가 바뀌면 집계 · 카드 · 실측 좌석 캐시를 다시
    
    const want=(MSUP.idx.days||[]).slice(-8),t1=dstr(dnum(today())-1);   // 처음엔 최근 8일만(가볍게) — 더 긴 기간은 화면에서 선택할 때 받음
    /* 3.30.7(S9-01): 최근 8일 새로 받기도 하루 받기(msupLiveDay)의 요청 순번을 같이 씀 — 먼저 시작한 요청의 답이 늦게 와도 나중에 시작한 요청이 받은 자료를 덮지 않음. 받지 못한 날은 1분 대기 · 404 유지 규칙을 그대로 따름 */
    await Promise.all(want.map(d=>{const c=MSUP.c[d];if(c&&(c.o?(d<t1||now-c.at<15*60e3):msupLiveHold(d)))return null;return msupLiveDay(d,true);}));
    MSUP.at=now;MSUP.recAt=-1;}catch(e){MSUP.at=MSUP.at||0;MSUP.err='공급 동향 자료를 받지 못했습니다('+(e.message||e)+'). 인터넷 연결과 「실시간 운항 → 받는 방법(웹 주소)」을 확인하세요.';}
  try{await msupAIdx();const al=msupAll();if(al.length)await msupEnsure(al.slice(-16));}catch(e){}
  MSUP.busy=false;}
/* ── 항공포털 날짜별 실적(2007 ~ 실시간 수집 전날): supa/YYYY-MM.json {days:{날짜:{"공항|D/A":{"항공사|상대":[운항,여객]}}}} ──
   실시간 수집이 있는 날(첫날 = 수집 시작일은 하루가 다 차지 않아 제외)은 실시간 자료(기종 · 결항)를 씀 */
const MSUP_KR=new Set(['ICN','GMP','CJU','TAE','CJJ','PUS','KWJ','YNY','MWX','RSU','USN','KPO','HIN','KUV','WJU','MPK','KAG','YEC','SSN','OSN','JDG','JCJ']);   // 한국 공항(옛 공항 · 군 공용 포함)
const msupKR=c=>MSUP_KR.has(c)||isKR(c);
const SUPA_BASE='https://raw.githubusercontent.com/OCW-1027/skydesk/supa-data/supa/';
async function msupAIdx(){const A=MSUP.A;if(A.idx)return A.idx;try{const r=await msupFetchTx(SUPA_BASE+'index.json?t='+Math.floor(Date.now()/3600e3),'i',{cache:'no-store'});if(r.ok){A.idx=JSON.parse(r.text.replace(/^\ufeff/,''));MSUP.ver++;}}catch(e){}return A.idx;}
/* 3.30.8(S10-01): 월 파일 검사 — 날짜 키(그 달) · 공항|방향 · 항공사|상대 · [운항(0 이상 수), 여객(수 또는 null)] 모양이 아니면 그 달 전체를 「받지 못한 달」로(일부 날짜만 남기지 않음) */
function msupAVal(ym,j){if(!j||typeof j.days!=='object'||!j.days||Array.isArray(j.days))throw new Error('형식');   // 3.31.0: 검사만 따로(시장 분석 월 이어 붙이기도 사용)
  for(const d in j.days){if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||d.slice(0,7)!==ym)throw new Error('날짜');const day=j.days[d];if(!day||typeof day!=='object'||Array.isArray(day))throw new Error('날 자료');
    for(const sk in day){const x=day[sk];if(!x||typeof x!=='object'||Array.isArray(x))throw new Error('공항 자료');for(const rk in x){const v=x[rk];if(!Array.isArray(v)||!v.length||!Number.isFinite(v[0])||v[0]<0||(v.length>1&&v[1]!=null&&!Number.isFinite(v[1])))throw new Error('값');}}}
  return j;}
function msupAChk(ym,j){msupAVal(ym,j);const out={};for(const d in j.days)out[d]=msupAConv(j.days[d]);return out;}
function msupAConv(day){const src={};for(const sk in day){const o={},x=day[sk];for(const rk in x){const v=x[rk];o[rk]=[v[0],0,{},null,v.length>1?v[1]:null];}src[sk]=o;}return {src,ap:1};}
async function msupAMonth(ym){const A=MSUP.A;if(A.m[ym])return;if(!A.idx||msupANone(ym)||msupAFailM(ym))return;   // 3.30.6(S8-02): 받지 못한 달은 1분 동안 다시 요청하지 않음(「새로 불러오기」는 바로 다시 시도)

  const p=A.busy[ym]||(A.busy[ym]=msupFetchTx(SUPA_BASE+ym+'.json','m').then(r=>r.ok?msupAChk(ym,JSON.parse(r.text.replace(/^\ufeff/,''))):null).catch(()=>null));   // 3.30.7(S9-02): 45초 안에 답이 없으면 받지 못한 달로 처리 · 3.30.8(S10-01): 받기 · 해석 · 검사 · 변환을 한 요청의 결과로
  const R=await p;if(A.busy[ym]===p)delete A.busy[ym];const F=A.fail||(A.fail={});if(A.m[ym])return;if(R){Object.assign(A.d,R);A.m[ym]=1;delete F[ym];MSUP.ver++;}else F[ym]=Date.now();}   // 3.30.4(S6-12): 받지 못한 달은 표시해 두고 1분 뒤부터 다시 시도
/* 한국공항공사 공항 실시간 자료는 2026-11-30 수집분부터 공동운항을 한 편으로 묶음 → 그 전날 자료는 인천만 씀(3.29.8) */
const MSUP_CS0='2026-11-30',msupFixLive=(d,o)=>{if(o&&o.src&&d<MSUP_CS0){for(const k of Object.keys(o.src))if(k.split('|')[0]!=='ICN')delete o.src[k];o.csCut=1;}return o;};
const msupLive0=()=>((MSUP.idx&&MSUP.idx.days)||[])[0]||'9999';   // 실시간 수집 첫날(하루가 다 차지 않음)
// 항공포털 실적(전날까지)이 있는 날은 항공포털을 씀(공동운항 중복 없음 · 여객 수 있음), 그 뒤(오늘 등)는 실시간 수집
function msupUseA(d,sm){if((sm||MSUP.sm)==='live')return false;const I=MSUP.A.idx;return !!(I&&d>=I.from&&d<=I.to);}
function msupGet(d){if(msupUseA(d)){const a=MSUP.A.d[d];if(a||MSUP.sm==='ap'||!msupGap(d))return a||null;}if(MSUP.sm==='ap')return null;const c=MSUP.c[d];return c?c.o:null;}   // 3.30.5(S7-03): 항공포털 자료를 사용할 수 없는 날(msupGap)은 실시간 수집으로
let MSUP_ALL={k:'',v:[]};
/* 3.30.9(S11-01): 날짜 목록 캐시 키 = 보기 + 항공포털 범위 + 실시간 수집 날짜 전체(길이 · 마지막 날짜가 같아도 중간 날짜가 바뀌면 다시 계산) + 오늘 */
function msupAll(){const I=MSUP.A.idx,L=(MSUP.idx&&MSUP.idx.days)||[],t0=today(),k=MSUP.sm+'|'+(I?I.from+'~'+I.to:'')+'|'+L.join(',')+'|'+t0;if(MSUP_ALL.k===k)return MSUP_ALL.v;
  const set=new Set(MSUP.sm==='ap'?[]:L);if(MSUP.sm!=='live'&&I&&I.from&&I.to)for(let n=dnum(I.from),e=dnum(I.to);n<=e;n++)set.add(dstr(n));MSUP_ALL={k,v:[...set].filter(d=>d<=t0).sort()};return MSUP_ALL.v;}
/* 반환: 'ok' 받음 · 'none' 그날 파일 없음(404) · 'fail' 통신 실패 등(다시 시도 대상) — 3.30.4(S6-10) */
/* 3.30.6(S8-01): 같은 날짜 요청은 하나로 합침(MSUP.cb) · 이미 받은 자료는 뒤늦은 실패 응답으로 덮지 않음 · 그날 파일 없음(404)은 「새로 불러오기」 전까지 다시 묻지 않고, 통신 실패는 1분 뒤부터 다시 시도 */
const msupLiveHold=d=>{const c=MSUP.c[d];return !!c&&(!!c.o||c.st==='none'||Date.now()-c.at<60e3);};
/* 3.30.7(S9-01): 요청마다 시작 순번(q)을 매겨 기록에 남김 — 나중에 시작한 요청이 이미 받은 자료는, 먼저 시작해 늦게 도착한 답(성공 · 실패 모두)이 덮지 않음.
   force = 받은 자료가 있어도 새로 받음(최근 8일 새로 받기). 진행 중인 요청이 있어도 새 요청을 시작하고, 진행 목록에는 가장 나중 요청을 둠 */
let MSUP_Q=0;
function msupLiveDay(d,force){const c=MSUP.c[d];if(!force&&msupLiveHold(d))return Promise.resolve(c.o?'ok':(c.st||'fail'));const B=MSUP.cb||(MSUP.cb={});if(!force&&B[d])return B[d];
  const q=++MSUP_Q,p=(async()=>{let st='fail';
    try{const b=msupBase(),x=await msupFetchTx(b+d+'.json?t='+Math.floor(Date.now()/600000),'d',{cache:'no-store'});if(!x.ok){if(x.status===404)st='none';throw 0;}const o=msupFixLive(d,JSON.parse(x.text.replace(/^\ufeff/,'')));const h=MSUP.c[d];if(h&&h.o&&h.q>q)return 'ok';MSUP.c[d]={at:Date.now(),o,q};MSUP.recAt=-1;MSUP.ver++;return 'ok';}
    catch(e){const h=MSUP.c[d];if(h&&h.o)return 'ok';if(h&&h.q>q)return h.st||'fail';MSUP.c[d]={at:Date.now(),o:null,st,q};return st;}})();
  B[d]=p;p.finally(()=>{if(B[d]===p)delete B[d];});return p;}
/* 3.30.4(S6-12) · 3.30.5(S7-03): 항공포털 일자별 자료를 지금 사용할 수 없는 날(msupGap) = ① 받은 달 안에서 날짜가 빠짐 ② 수집 목록(index.months)에 그 달이 없음(msupANone) ③ 그 달을 받지 못함(msupAFail, 1분 뒤 재시도).
   이런 날은 「더 받을 것」으로 분류하지 않고, 실시간 수집에 그날이 있으면 그것으로 채우며, 없으면 자료 없는 날로 표시 */
const msupANone=ym=>{const I=MSUP.A.idx;if(!I)return false;const S=I._ms||(I._ms=new Set(I.months||[]));return !S.has(ym);},msupAFailM=ym=>{const t=(MSUP.A.fail||{})[ym];return !!t&&Date.now()-t<60e3;},msupAFail=d=>msupAFailM(d.slice(0,7));
const msupGap=(d,sm)=>msupUseA(d,sm)&&!MSUP.A.d[d]&&(!!MSUP.A.m[d.slice(0,7)]||msupANone(d.slice(0,7))||msupAFail(d));
const msupLiveNeed=(ds,sm)=>{sm=sm||MSUP.sm;const L=new Set((MSUP.idx&&MSUP.idx.days)||[]);return [...new Set(ds)].filter(d=>L.has(d)&&!msupLiveHold(d)&&(!msupUseA(d,sm)||(sm!=='ap'&&msupGap(d,sm))));};
/* 3.30.6(S8-01 · S8-02): 날짜는 한 번씩만 · 월 파일과 실시간 수집은 따로 요청 — 월 파일을 받지 못해 생긴 빈 날은 같은 흐름에서 바로 실시간 수집으로 채움(월 파일은 다시 묻지 않음) */
/* 3.30.8(S10-04): 조회 시작 때의 보기(sm)로 끝까지 판정. tok(화면 조회 키)를 받으면, 월 파일을 기다리는 사이 화면 조건이 바뀐 경우 뒤 단계(빈 날의 실시간 수집)를 보내지 않음 — 이미 보낸 요청은 그대로 공유 */
async function msupEnsure(ds,tok){const sm=MSUP.sm,u=[...new Set(ds)],ms=new Set(u.filter(d=>msupUseA(d,sm)).map(d=>d.slice(0,7))),lv=msupLiveNeed(u,sm).map(d=>msupLiveDay(d));await Promise.all([...ms].map(msupAMonth));if(tok&&MSUP.qk!==tok){await Promise.all(lv);return;}await Promise.all(lv.concat(msupLiveNeed(u,sm).map(d=>msupLiveDay(d))));}
/* 3.30.6(S8-03): 그날 집계에 실제로 쓴 자료 — s: 'A' 항공포털 · 'L' 실시간 수집 · 'S' 항공포털 자료가 없어 실시간 수집으로 대체 · '' 자료 없음(기간에서 제외)
   why: 'none' 수집 목록에 없는 달 · 'fail' 그 달 수신 실패 · 'day' 받은 달 안의 날짜 누락 · 'live' 실시간 수집 없음 · 'lfail' 실시간 수집 수신 실패 */
/* 3.30.7(S9-04): 지금 보기에서 자료를 갖고 있는 범위 밖의 날 — 항공포털 실적만: 항공포털 범위 밖 · 실시간 수집만: 수집 첫날 전 · 자동: 둘 중 이른 첫날 전 */
function msupOut(d){const I=MSUP.A.idx,L=(MSUP.idx&&MSUP.idx.days)||[],l0=L[0]||'9999';if(MSUP.sm==='ap')return !I||d<I.from||d>I.to;if(MSUP.sm==='live')return d<l0;return d<(I&&I.from<l0?I.from:l0);}
function msupSrcOf(d){const ua=msupUseA(d);if(ua&&MSUP.A.d[d])return {s:'A',why:''};const ym=d.slice(0,7),why=ua?(msupANone(ym)?'none':MSUP.A.m[ym]?'day':'fail'):'';if(msupGet(d))return {s:ua?'S':'L',why};const c=MSUP.c[d],lf=!!(c&&!c.o&&c.st==='fail');return {s:'',why:why||(msupOut(d)?'out':lf?'lfail':'live'),lf:ua&&lf&&MSUP.sm!=='ap'};}   // lf: 항공포털 자료가 없어 실시간 수집으로 채우려 했으나 그것도 받지 못한 날
const MSUP_WHY={none:'목록 누락',fail:'수신 실패',day:'날짜 누락',live:'실시간 수집 없음',lfail:'실시간 수집 수신 실패',out:'보유 범위 밖'};
/* 3.30.8(S10-03): xc = 자료 목록에 없는 달력 날짜 — 예전에 받아 둔 자료가 남아 있어도 집계(ok)에 넣지 않고 제외(보유 범위 밖 · 실시간 수집 없음)로만 셈 → 출처 합계와 주간 값의 분모가 같은 날짜를 봄 */
function msupSrcCnt(ds,xc){const z={A:0,L:0,S:0,X:0,xl:0,sw:{},xw:{},xd:[],ok:[],gm:{}};for(const d of (xc||[])){const why=msupOut(d)?'out':'live';z.X++;z.xw[why]=(z.xw[why]||0)+1;z.xd.push(d);}for(const d of ds){const x=msupSrcOf(d);if(x.why==='none'||x.why==='fail')z.gm[d.slice(0,7)]=1;if(!x.s){z.X++;if(x.lf)z.xl++;z.xw[x.why]=(z.xw[x.why]||0)+1;z.xd.push(d);}else{z[x.s]++;z.ok.push(d);if(x.s==='S')z.sw[x.why]=(z.sw[x.why]||0)+1;}}z.xd.sort();return z;}
const msupNeedLoad=ds=>ds.some(d=>msupUseA(d)&&!MSUP.A.d[d]&&!msupGap(d))||msupLiveNeed(ds).length>0;
const msupIc=al=>(typeof MKIATA!=='undefined'&&MKIATA[al])||al;
// 국적 항공사(IATA 2자리 · ICAO 3자리)만 국적 FSC · LCC, 그 밖은 모두 외항사(3.26.2: 이름만 등록된 외항사가 구분 없음으로 나오던 문제, 파라타항공 WE가 외항사로 나오던 문제)
const MSUP_KRAL={KE:'F',OZ:'F','7C':'L',LJ:'L',TW:'L',BX:'L',RS:'L',ZE:'L',YP:'L',RF:'L','4V':'L',WE:'L','4H':'L'};
const msupGrp=al=>{if(MSUP_KRAL[al])return MSUP_KRAL[al];const a=MKAL[msupIc(al)];return (a&&a[1])||'X';};
const MSUP_ALN={WE:'파라타항공','9G':'썬푸꾸옥항공',GJ:'룽에어',QW:'칭다오항공',ZG:'집에어 도쿄',JQ:'젯스타',VZ:'타이 비엣젯',QV:'라오항공',AI:'에어인디아',AM:'아에로멕시코',JD:'수도항공',SK:'스칸디나비아항공',VS:'버진 애틀랜틱',GS:'톈진항공','8M':'미얀마국제항공',HH:'카노트 샤르크',M0:'에어로 몽골리아',ZA:'스카이 앙코르 항공',BI:'로열브루나이항공',NQ:'에어재팬',UL:'스리랑카항공','7L':'실크웨이 웨스트','3S':'에어로로직'};   // 항공포털 실적에만 나오는 항공사 이름
const msupAlN=al=>{const a=(MKAL[msupIc(al)]||[''])[0]||MSUP_ALN[al];if(a)return a;const ds=msupDays();for(let i=ds.length-1;i>=0;i--){const n=((msupGet(ds[i])||{}).names||{})[al];if(n)return n;}return '';};
const msupIsOwn=al=>{try{return al===frOwn();}catch(e){return false;}};
const msupRegOf=(oth,dom)=>{if(dom)return '국내';let c='';try{c=mkGeo(oth).cty;}catch(e){}return c==='KR'?'국내':MKC[c]?MKC[c][1]:'기타';};
const msupApN=c=>{let n='';try{if(MK.d){const x=mkDI(c);if(x&&x.nm&&x.nm!==c)n=x.nm;}}catch(e){}const k=(APT[c]||STN0[c]||[''])[0]||'';return n&&(/[가-힣]/.test(n)||!k)?n:k;};
/* 좌석: 기번 입력 → 자사 기재(기재 관리) → 항공사 × 기종 입력 → 기종 대표 좌석 → (3.29.9) 최근 실시간 수집의 같은 항공사 × 노선 편당 좌석 → 시장 자료 편당 공급석 → 최근 실측 항공사 평균 → 189 */
/* ── 3.30.3 항공사 통합: 아시아나항공(OZ · AAR)은 2026-12-17 출발편부터 대한항공 편명(KE)으로 운항(대한항공 공지) ──
   ① 좌석: 통합 뒤 KE로 뜨는 옛 아시아나 기체는 기번으로 아시아나 좌석 배치(A380 495석 등)를 씀 — 기번 목록 = 아래 고정 목록(2026-11-29 ~ 12-03 인천 실시간 수집 51대)
      + 받아 둔 실시간 자료에서 OZ로 뜬 기번(통합 전날까지) + 통합 뒤 처음 열 때 통합 전 7일 자료에서 한 번 더 모아 저장(sd-exreg)
   ② 보기: 「아시아나 → 대한항공 합쳐 보기」(기본 = 통합일부터 켜짐) — 켜면 공급 동향 · 시장 분석에서 OZ · AAR 줄을 KE · KAL로 합쳐 전년 · 전기 비교가 끊기지 않음 */
const AL_MRG=[{f:'OZ',fi:'AAR',t:'KE',ti:'KAL',d:'2026-12-17',nm:'아시아나항공 → 대한항공'}];
const MSUP_EXREG0={'HL7578':'359','HL7579':'359','HL7625':'388','HL7626':'388','HL7634':'388','HL7640':'388','HL7700':'772','HL7732':'772','HL7740':'333','HL7747':'333','HL7754':'333','HL7756':'772','HL7771':'359','HL7775':'772','HL7791':'772','HL7793':'333','HL7794':'333','HL7795':'333','HL8039':'321','HL8060':'321','HL8074':'321','HL8078':'359','HL8079':'359','HL8254':'772','HL8258':'333','HL8259':'333','HL8284':'772','HL8286':'333','HL8293':'333','HL8308':'359','HL8359':'359','HL8360':'359','HL8361':'359','HL8362':'359','HL8364':'32Q','HL8371':'32Q','HL8381':'359','HL8382':'359','HL8383':'359','HL8398':'32Q','HL8399':'32Q','HL8510':'32Q','HL8511':'32Q','HL8521':'359','HL8522':'359','HL8533':'32Q','HL8534':'32Q','HL8582':'32Q','HL8584':'32Q','HL8586':'32Q','HL8705':'32Q'};
function alMrgOn(){let v=null;try{v=localStorage.getItem('sd-almrg');}catch(e){}return v==='1'?true:v==='0'?false:today()>=AL_MRG[0].d;}
function alMrgSet(on){try{localStorage.setItem('sd-almrg',on?'1':'0');}catch(e){}}
const alMrgA=al=>{if(!alMrgOn())return al;for(const m of AL_MRG){if(al===m.f)return m.t;if(al===m.fi)return m.ti;}return al;};
let MSUP_EXREG=null;
function msupExReg(){if(!MSUP_EXREG){MSUP_EXREG=Object.assign({},MSUP_EXREG0);try{Object.assign(MSUP_EXREG,JSON.parse(localStorage.getItem('sd-exreg')||'{}'));}catch(e){}}
  const ck=Object.keys(MSUP.c).length+'|'+MSUP.ver;if(MSUP.exK!==ck){MSUP.exK=ck;let add=0;for(const d in MSUP.c){if(d>=AL_MRG[0].d)continue;const L=MSUP.c[d]&&MSUP.c[d].o;if(!L||!L.src)continue;const RG=L.regs||{};
    for(const sk in L.src)for(const rk in L.src[sk]){if(!rk.startsWith('OZ|'))continue;const z=L.src[sk][rk];for(const g in (z[3]||{})){if(!MSUP_EXREG[g]){MSUP_EXREG[g]=((RG[g]||[])[1])||'';add++;}}}}
    if(add)try{localStorage.setItem('sd-exreg',JSON.stringify(MSUP_EXREG));}catch(e){}}
  return MSUP_EXREG;}
// 통합 뒤: 통합 전 7일 실시간 자료에서 OZ 기번을 모아 둠. 3.30.4(S6-10): 날짜별로 받은 날만 완료로 적고(sd-exreg-days), 통신 실패한 날은 다음에 열 때 다시 받음 — 7일이 다 끝나야 sd-exreg-ok
async function msupExRegLearn(){try{const D0=AL_MRG[0].d;if(today()<D0||localStorage.getItem('sd-exreg-ok')===D0)return;const n=dnum(D0);let done=[];try{done=JSON.parse(localStorage.getItem('sd-exreg-days')||'[]');}catch(e){}const S=new Set(Array.isArray(done)?done:[]);
  await Promise.all([1,2,3,4,5,6,7].map(async k=>{const d=dstr(n-k);if(S.has(d))return;const st=await msupLiveDay(d);   /* 3.30.7(S9-03): 받지 못한 날도 하루 받기의 1분 대기를 그대로 따름(바로 다시 받으려면 「새로 불러오기」) */
    if(st==='ok'||st==='none')S.add(d);}));
  MSUP.ver++;msupExReg();localStorage.setItem('sd-exreg-days',JSON.stringify([...S].sort()));if([1,2,3,4,5,6,7].every(k=>S.has(dstr(n-k))))localStorage.setItem('sd-exreg-ok',D0);}catch(e){}}
function msupRegSeat(g,al,ty){const o=stRec('rsc','R:'+g);if(o&&o.s)return [+o.s,'기번 입력'];const t=tailById(g)||(/^HL/.test(g)?tailById(g.slice(2)):tailById('HL'+g));if(t&&t.seats)return [t.seats,'자사 기재'];
  /* 좌석 배치는 기체(기번)에 붙는 값이라 운항일과 무관 — 옛 OZ 기체 목록의 기번은 KE 편명으로 떠도 OZ 배치(통합일 전 KE 편에 그 기체가 들어온 경우도 실제 좌석은 OZ 배치). 개조 등으로 바뀌면 「기번 입력」이 먼저(3.30.4 S6-03 검토) */
  for(const m of AL_MRG)if(al===m.t){const x=msupExReg()[g];if(x!=null){const v2=msupTySeat(m.f,ty||x);if(v2)return [v2[0],'옛 '+m.f+' 기체 '+v2[1]];}}   // 3.30.3
  const v=msupTySeat(al,ty);return v?[v[0],v[1]]:null;}
const MSUP_ATS={'ZG|788':290,'YP|789':326,
  // 3.30.1: 국적 항공사 기종별 실제 좌석(공개 좌석 배치도 · 2026-12 확인, 배치가 여러 개면 대수 많은 쪽 · 가중 평균) — 대한항공 · 아시아나는 비즈니스석이 있어 기종 대표 좌석보다 적거나(A321neo 182 · 186 ↔ 232), 아시아나 A380처럼 많음(495 ↔ 407)
  'KE|223':140,'KE|32Q':182,'KE|333':272,'KE|359':311,'KE|388':407,'KE|738':138,'KE|739':182,'KE|748':368,'KE|74H':368,'KE|773':338,'KE|77W':283,'KE|781':325,'KE|789':278,'KE|7M8':158,
  'OZ|321':174,'OZ|32Q':186,'OZ|333':298,'OZ|359':311,'OZ|388':495,'OZ|772':301,
  /* 3.185.2: 외항사 · 신규 배치 — 공개 좌석 배치도와 항공포털 편당 탑승객(12월, 같은 기종만 뜬 날)을 비교해 수정. 배치가 여러 개면 가운데 값 */
  'TR|788':331,'TR|789':375,'JQ|788':335,'5J|339':459,'5J|333':436,'WE|332':294,'AC|789':298,'AI|788':256,'AS|789':300,'HA|789':300,'CZ|359':330,'EK|388':484,'EY|351':371,'GA|339':301,'HY|788':246,'LO|788':252,'LO|789':294,'VJ|321':230,
  'TG|788':256,'TG|789':298,'TG|359':321,'TG|77W':348,'CI|32Q':180,'BR|321':184,'BI|32N':150,'CA|321':185,'MU|321':182,'QV|320':142,
  'LJ|772':393,'TW|332':246,'TW|333':347,'TW|77W':331,'BX|321':215,'BX|32Q':232,'RS|321':212};   // 3.29.9: 기종 대표 좌석과 크게 다른 항공사 × 기종(공개 좌석 배치) — 「기번 · 좌석 배치표」에서 수정하면 그 값이 먼저
function msupTySeat(al,ty){if(!ty)return null;const o=stRec('rsc','T:'+al+'|'+ty);if(o&&o.s)return [+o.s,'항공사 기종 입력'];if(MSUP_ATS[al+'|'+ty])return [MSUP_ATS[al+'|'+ty],'항공사 기종 기본'];return MSUP_TS[ty]?[MSUP_TS[ty],'기종 대표']:null;}
function msupSeat(al,kr,oth,types,n,regs,RG){const D=MK.d;let s=0,k=0;const byTy={};
  if(regs)for(const g in regs){const c=regs[g],ty=((RG||{})[g]||[])[1]||'',v=msupRegSeat(g,al,ty);if(v){s+=v[0]*c;k+=c;if(ty)byTy[ty]=(byTy[ty]||0)+c;}}
  for(const t in types){const rem=types[t]-(byTy[t]||0);if(rem<=0)continue;const v=msupTySeat(al,t);if(v){s+=v[0]*rem;k+=rem;}}
  if(k>=n)return {s,e:'기종'};const rest=n-k;let pf=null;const ic=msupIc(al);
  /* 3.31.1(S13-02): 기종을 모르는 편은 시장 분석 좌석 설정을 먼저 — 노선 입력 → 항공사 입력(모든 노선) → 노선 실적 → 항공사 입력(실적 없는 노선) → 같은 도착지 · 항공사 평균(시장 분석 mkSeatEst와 같은 순서). 기번 · 기종 좌석은 그대로 우선 */
  /* 3.31.2(S14-03): 방향 기록이 아니라 유효한 좌석 값(0보다 큰 수)으로 고름 — 정방향에 기종 설명만 있으면 반대 방향 좌석 */
  const C=(DB&&DB.mkCfg)||{},rv=x=>x&&+x.s>0?x:null,mr=rv((C.rt||{})[ic+'|'+kr+'-'+oth])||rv((C.rt||{})[ic+'|'+oth+'-'+kr]),ma=(C.al||{})[ic];
  let pe='시장 자료';if(mr&&+mr.s>0){pf=+mr.s;pe='시장 분석 입력(노선)';}else if(ma&&+ma.s>0&&ma.all){pf=+ma.s;pe='시장 분석 입력(항공사)';}
  else if(D&&D.spfR){const okS=v=>v>=40?v:null;   /* 3.185.2: 시장 자료의 편당 좌석이 40석 미만이면 자료 오류로 보고 쓰지 않음(대구–괌 4석 → 5,414%) */
    pf=okS(D.spfR[ic+'|'+kr+'-'+oth])||okS(D.spfR[ic+'|'+oth+'-'+kr])||null;if(!pf&&ma&&+ma.s>0){pf=+ma.s;pe='시장 분석 입력(항공사)';}
    if(!pf&&!msupKR(oth)){pf=(D.spfMD&&D.spfMD[ic+'|'+oth])||(D.spfD&&D.spfD[ic+'|'+oth])||null;if(pf)pe='시장 자료(같은 도착지)';}if(!pf){pf=D.spfA[ic]||null;if(pf)pe='시장 자료(항공사 평균)';}}
  else if(ma&&+ma.s>0){pf=+ma.s;pe='시장 분석 입력(항공사)';}
  return {s:s+rest*(pf||189),e:k?'기종+추정':pf?pe:'기본값'};}
/* 3.29.9: 최근 실시간 수집(인천 = 기번 · 기종 있음)에서 항공사 × 공항 × 상대 공항의 편당 좌석 → 기종이 없는 줄(항공포털 실적 · 한국공항공사 공항)의 좌석 추정에 먼저 씀 */
function msupLiveSeat(){const ck=Object.keys(MSUP.c).length+'|'+MSUP.ver+'|'+MSUP.at+'|'+msupSeatSig();if(MSUP.ls&&MSUP.lsK===ck)return MSUP.ls;const A={},B={},C={},N={};
  for(const d in MSUP.c){const O=MSUP.c[d]&&MSUP.c[d].o;if(!O||!O.src)continue;const RG=O.regs||{};
    for(const sk in O.src){const ap=sk.split('|')[0],rows=O.src[sk];for(const rk in rows){const [al,oth]=rk.split('|'),z=rows[rk];if(!z||!z[0])continue;const q=msupSeat(al,ap,oth,z[2],z[0],z[3],RG);if(q.e!=='기종')continue;
      for(const [M,k] of [[A,al+'|'+ap+'|'+oth],[A,al+'|'+oth+'|'+ap],[B,al]].concat(msupKR(oth)?[]:[[C,al+'|'+oth]])){const v=M[k]||(M[k]=[0,0]);v[0]+=q.s;v[1]+=z[0];}if(Object.keys(z[2]||{}).every(t=>MSUP_NB.has(t))){const v=N[al]||(N[al]=[0,0]);v[0]+=q.s;v[1]+=z[0];}}}}
  MSUP.ls={A,B,C,N};MSUP.lsK=ck;return MSUP.ls;}
function msupSeatFix(q,al,ap,oth,n){if(q.e==='기종'||/^시장 분석 입력/.test(q.e))return q;   // 3.31.1(S13-02): 사용자가 넣은 좌석은 실측 추정보다 우선
  const L=msupLiveSeat(),a=L.A[al+'|'+ap+'|'+oth];if(a&&a[1]>=2&&q.e!=='기종+추정')return {s:n*a[0]/a[1],e:'최근 실측 기종'};
  // 3.30.1: 노선 자료가 없는 줄 — 인천이 아닌 공항(김해 · 대구 · 청주 …)은 대형기가 거의 없어 그 항공사 소형기 평균, 인천은 같은 항공사 · 같은 도착지 실측
  const rough=q.e==='기본값'||q.e==='시장 자료(항공사 평균)'||q.e==='시장 자료(같은 도착지)';
  if(rough&&ap!=='ICN'){const nb=L.N[al];if(nb&&nb[1]>=4)return {s:n*nb[0]/nb[1],e:'최근 실측 소형기(항공사 평균)'};}
  if((q.e==='기본값'||q.e==='시장 자료(항공사 평균)'||q.e==='시장 자료(같은 도착지)')&&!msupKR(oth)){const c=L.C[al+'|'+oth];if(c&&c[1]>=2)return {s:n*c[0]/c[1],e:'최근 실측 기종(같은 도착지)'};}   // 3.30.1: 김해 – 나리타처럼 기종을 모르는 줄은 같은 항공사가 인천 – 나리타에 실제로 쓴 좌석(전체 평균은 A330 · 777이 섞여 큼)
  if(q.e==='기본값'){const b=L.B[al];if(b&&b[1]>=2)return {s:n*b[0]/b[1],e:'최근 실측 기종(항공사 평균)'};}return q;}
/* 3.30.1: 항공포털 일자별 노선 실적의 운항 편수에는 같은 항공사 · 노선의 화물기가 섞임(대한항공 인천–홍콩 12편 중 여객 6편 등) → 공급석이 부풀고 탑승률이 낮게 나옴.
   같은 날 같은 공항의 실시간 수집(여객 편만, 공동운항 중복 제외)이 있으면 공급석을 실시간 여객 편 기준으로, 없으면 겹치는 날의 「여객 편 ÷ 항공포털 편」 비율(2일 이상)로 줄임 */
function msupPaxShare(){const Ad=(MSUP.A&&MSUP.A.d)||{},ck=Object.keys(MSUP.c).length+'|'+MSUP.ver+'|'+MSUP.at+'|'+Object.keys(Ad).length;if(MSUP.ps&&MSUP.psK===ck)return MSUP.ps;const R={};
  for(const d in MSUP.c){const L=MSUP.c[d]&&MSUP.c[d].o,A=Ad[d];if(!L||!L.src||!A||!A.src)continue;
    for(const sk in A.src){const ls=L.src[sk];if(!ls)continue;const ap=sk.split('|')[0];for(const rk in A.src[sk]){const z=A.src[sk][rk],lz=ls[rk];if(!z||!z[0]||!lz||!lz[0])continue;const [al,oth]=rk.split('|'),k=al+'|'+ap+'|'+oth,v=R[k]||(R[k]=[0,0,{}]);v[0]+=z[0];v[1]+=Math.min(lz[0],z[0]);v[2][d]=1;}}}
  for(const k in R)R[k]=[R[k][1]/R[k][0],Object.keys(R[k][2]).length];MSUP.ps=R;MSUP.psK=ck;return R;}
// 화물기를 같은 항공사 코드로 운항하는 곳만 보정(진에어 · 홍콩익스프레스처럼 화물기가 없는데 실시간 쪽 편수가 적은 날은 수집 누락일 수 있어 건드리지 않음)
const MSUP_FRT=new Set(['KE','OZ','CA','MU','CZ','CX','CI','BR','SQ','TK','EK','QR','ET','NH','LH','AF','KL','EY','MH','TG']);
const MSUP_NB=new Set(['738','7M8','73H','7M9','737','739','73J','320','32N','321','32Q','319','32A','32B','223','221','E90','E95','E75','AT7','DH4','CR9']);   // 소형기(통로 하나)
const MSUP_RGH=new Set(['시장 자료','시장 자료(같은 도착지)','최근 실측 소형기(항공사 평균)','시장 자료(항공사 평균)','기본값','기종+추정','최근 실측 기종(항공사 평균)','최근 실측 기종(같은 도착지)']);   // 기종 정보 없이 잡은 좌석(탑승률 「≈」 표시)
// 받은 날짜 → 줄 목록(날짜 · 항공사 · 노선 · 운항 · 결항 · 기종 · 공급석)
/* 3.31.0: 좌석 지문 — 공급 동향이 쓰는 좌석 근거(좌석 입력 rsc · 자사 기재 좌석 · 시장 분석 좌석 추정 MK.dv)가 어느 화면에서 바뀌든 집계 · 실측 좌석 · 찾기 카드를 다시 계산 */
/* 3.31.1(S13-01): 지문을 실제 좌석 값으로 — 좌석 입력은 키 · 좌석 · 삭제 여부 전체, 자사 기재는 기번 · 좌석, 시장 분석 좌석 설정(DB.mkCfg)은 내용 전체. 기록 수 · 마지막 시각이 같아도(팀 공유 병합 · 복원) 값이 바뀌면 다시 계산 */
function msupH32(h,x){for(let i=0;i<x.length;i++)h=(h*31+x.charCodeAt(i))|0;return h;}
function msupSeatSig(){const R=(DB&&DB.rsc)||{};let h=7,n=0;for(const k of Object.keys(R).sort()){const r=R[k]||{};n++;h=msupH32(h,k+'='+(r.del?'x':(r.s==null?'':r.s))+';');}
  for(const t of (DB&&DB.tails)||[])h=msupH32(h,(t.id||'')+':'+(t.seats||'')+';');let c='';try{c=JSON.stringify((DB&&DB.mkCfg)||{});}catch(e){}h=msupH32(h,c);return n+'.'+h+'.'+(MK.dv||0);}
function msupRecs(){const ck=MSUP.at+'|'+MSUP.ver+'|'+MSUP.sm+'|'+(MK.d?1:0)+'|'+(alMrgOn()?1:0)+'|'+msupSeatSig();if(MSUP.rec&&MSUP.recAt===ck)return MSUP.rec;const out=[],days=msupDays();let PS=null;
  for(const d of days){const O=msupGet(d),src=O.src||{},RG=O.regs||{},col=new Set(Object.keys(src).map(k=>k.split('|')[0])),isA=!!O.ap;
    for(const sk in src){const [ap,io]=sk.split('|'),rows=src[sk];for(const rk in rows){const [al,oth]=rk.split('|'),z=rows[rk],dom=msupKR(oth);
      if(dom&&!(io==='D'||!col.has(oth)))continue;   // 국내선은 한 번만(출발 쪽, 출발 공항 자료가 없으면 도착 쪽)
      const key=dom&&ap>oth?oth+'-'+ap:ap+'-'+oth,q=msupSeatFix(msupSeat(al,ap,oth,z[2],z[0],z[3],RG),al,ap,oth,z[0]);
      let s1=q.s,fx=0,rt=0;
      /* 3.186.1: 항공포털 줄 — 같은 날 · 같은 공항 · 항공사 · 노선 · 방향의 실시간 자료에 기종이 모두 있으면 그날 실제 좌석을 먼저 씀. 실시간 편수가 적으면 있는 편만 실제 좌석, 나머지는 위의 평균 */
      const Lo=isA&&MSUP.c[d]&&MSUP.c[d].o,lr=Lo&&Lo.src&&Lo.src[sk]&&Lo.src[sk][rk],av=z[0]?q.s/z[0]:0;let real=0,ln=0;
      if(lr&&lr[0]>0&&z[0]>0){const a=msupSeat(al,ap,oth,lr[2],lr[0],lr[3],Lo.regs||{});if(a.e==='기종'){real=a.s/lr[0];ln=Math.min(lr[0],z[0]);}}
      const st=n=>real?real*Math.min(ln,n)+av*Math.max(0,n-ln):av*n;if(real){s1=st(z[0]);rt=ln;if(ln>=z[0])q.e='그날 기종';else q.e=MSUP_RGH.has(q.e)?'기종+추정':'그날 기종 + 최근 평균';}
      /* 3.185.2: ① 화물기는 인천에서만 뺌(김포 · 김해 · 제주 등은 국제 · 국내 화물기가 없는데 실시간 편수가 적은 날이 많아 김포–하네다가 190%로 나왔음) ② 뺀 뒤에도 그날 탑승객이 앉을 만큼의 편은 남김 */
      const spf=z[0]?s1/z[0]:0,keep=n=>Math.min(z[0],Math.max(n,spf>0&&z[4]>0?Math.ceil(z[4]/spf-.02):0));
      if(isA&&ap==='ICN'&&MSUP_FRT.has(al)){const L=MSUP.c[d]&&MSUP.c[d].o,ls=L&&L.src&&L.src[sk],lz=ls&&ls[rk];
        if(lz&&lz[0]>0&&lz[0]<z[0]){const n=keep(lz[0]);fx=z[0]-n;s1=st(n);if(real&&ln>=n)q.e='그날 기종';}
        else if(!ls){   /* 그날 그 공항 · 구분(출발/도착)의 실시간 자료가 없을 때만 겹치는 날 비율 — 실시간 수집은 공항 × 구분 단위라 한쪽만 빠진 날도 그쪽은 수집 누락(3.30.4 S6-05 검토) */
          const P=(PS||(PS=msupPaxShare()))[al+'|'+ap+'|'+oth];if(P&&P[1]>=2&&P[0]<0.97){const n=keep(z[0]*P[0]);fx=z[0]-n;s1=spf*n;}}}
      const tiny=isA&&z[0]>0&&z[4]>0&&z[4]/z[0]<10&&MSUP_RGH.has(q.e);if(tiny)s1=0;   // 3.185.2: 한 편에 10명 미만이고 기종을 모르는 편 = 자가용 · 소형 전세기로 보고 공급석 · 탑승률에서 뺌(김포–샌프란시스코 1명 → 0.6%)
      const alv=alMrgA(al);   // 3.30.3: 합쳐 보기면 OZ → KE(좌석은 위에서 원래 항공사 기준으로 이미 계산)
      out.push({d,al:alv,ap,io,oth,key,dom,reg:msupRegOf(oth,dom),g:msupGrp(alv),f:z[0],c:z[1],t:z[2],s:s1,e:q.e,fx,rg:z[3]||null,RG,rt:isA?rt:(q.e==='기종'?z[0]:0),p:isA?(z[4]||0):null,A:isA&&z[4]!=null&&!tiny});}}}
  MSUP.rec=out;MSUP.recAt=ck;return out;}
function msupDays(){return msupAll().filter(d=>msupGet(d));}
/* 3.30.7(S9-04): 직접 선택은 달력 날짜가 기준 — 자료 목록에 없는 날(xc)은 요청 · 집계 대상(cur)에는 넣지 않되 출처 합계와 제외 사유에는 남김(오늘 이후 날짜는 제외) */
/* 3.30.8(S10-03): 자료 목록이 비어 있어도 직접 선택의 달력 날짜는 모두 제외로 셈 */
const msupCal=(has)=>{const xc=[],t0=today(),e=dnum(MSUP.to<t0?MSUP.to:t0);for(let n=dnum(MSUP.from);n<=e;n++){const d=dstr(n);if(!has.has(d))xc.push(d);}return xc;};
function msupWin(){let ds=msupAll();if(!ds.length)return {cur:[],pre:[],xc:MSUP.days==='c'&&MSUP.from&&MSUP.to?msupCal(new Set()):[]};let cur,xc=[];const I=MSUP.A.idx;
  if(MSUP.sm==='auto'&&MSUP.days!=='c'&&I&&I.to&&dnum(ds[ds.length-1])-dnum(I.to)<=2)ds=ds.filter(d=>d<=I.to);   // 최근 N일 = 항공포털 실적이 있는 어제까지(오늘 · 내일 계획은 실시간 수집이라 섞지 않음)
  if(MSUP.days==='c'&&MSUP.from&&MSUP.to){cur=ds.filter(d=>d>=MSUP.from&&d<=MSUP.to);xc=msupCal(new Set(cur));}else cur=ds.slice(-(+MSUP.days||7));
  let pre;if(MSUP.cmp==='yoy'){const has=new Set(ds);pre=cur.map(d=>dstr(dnum(d)-364)).filter(d=>has.has(d));}   // 52주 전(요일 맞춤)
  else{const i0=ds.indexOf(cur[0]);pre=i0>0?ds.slice(Math.max(0,i0-cur.length),i0):[];}
  return {cur,pre,xc};}
/* 3.32.0: 비교 요일 맞춤 — 요일마다 두 기간의 날 수를 적은 쪽에 맞춤(남는 날은 상대 기간에 짝(k일 차이)이 없는 날 → 이른 날 순으로 뺌). k = 52주 전 비교 364일, 바로 앞 비교는 두 기간 시작일 차이를 7일 단위로 */
function msupWdMatch(cur,pre,k){const C=new Set(cur),P=new Set(pre),wd=d=>((dnum(d)%7)+7)%7,grp=a=>{const g={};for(const d of a)(g[wd(d)]=g[wd(d)]||[]).push(d);return g;},gc=grp(cur),gp=grp(pre),dc=[],dp=[];
  for(let w=0;w<7;w++){const a=gc[w]||[],b=gp[w]||[];let n=a.length-b.length;if(!n)continue;const L=n>0?[a,P,-k,dc]:[b,C,k,dp];n=Math.abs(n);
    const ord=L[0].slice().sort((x,y)=>(L[1].has(dstr(dnum(x)+L[2]))?1:0)-(L[1].has(dstr(dnum(y)+L[2]))?1:0)||(x<y?-1:1));L[3].push(...ord.slice(0,n));}
  const sc=new Set(dc),sp=new Set(dp);return {cur:cur.filter(d=>!sc.has(d)),pre:pre.filter(d=>!sp.has(d)),dc:dc.sort(),dp:dp.sort()};}
function msupPass(r,ignore){const S=MSUP;if(S.sc==='intl'&&r.dom)return false;if(S.sc==='dom'&&!r.dom)return false;
  if(S.org&&r.ap!==S.org&&!(r.dom&&r.oth===S.org))return false;if(ignore!=='reg'&&S.reg&&r.reg!==S.reg)return false;if(ignore!=='grp'&&S.grp&&r.g!==S.grp)return false;
  if(ignore!=='route'&&S.route&&r.key!==S.route)return false;return true;}
const msupAcc=()=>({f:0,fd:0,fa:0,c:0,s:0,p:0,pa:0,sa:0,na:0,n:0,t:{},al:{},rk:{},dd:{},pd:{}});
// 탑승객 · 탑승률 표시 조건(빌드 3.26.3): 여객 수가 있는 날짜가 대상 날짜의 90% 이상(줄 수가 아니라 날짜 기준)
/* 3.185.2: 분모는 항공포털 여객이 나올 수 있는 날(포털 마지막 날까지)만 — 「직접 선택」에 오늘이 들어가면 오늘 뜬 노선이 모두 6일/7일 = 86%가 되어 탑승률이 「–」로 사라지던 문제 */
const msupPTo=()=>{const I=MSUP.A&&MSUP.A.idx;return I&&I.to?I.to:'9999';};
const msupPN=a=>{const t=msupPTo();return a.filter(d=>d<=t).length;};   // 그 기간 가운데 여객이 나올 수 있는 날 수(주간 탑승객은 이 날 수로 나눔)
const msupDc=x=>{const t=msupPTo(),k=Object.keys(x.dd);return {all:k.filter(d=>d<=t).length,pax:Object.keys(x.pd).length,late:k.filter(d=>d>t).length};};
const msupOkA=x=>{const c=msupDc(x);return c.all>0&&x.pa>0&&c.pax>=c.all*0.9;};
/* 탑승률(3.29.9) = 탑승객 ÷ 여객 자료가 있는 편의 공급석 — 여객 자료가 있는 날이 90% 이상일 때만 */
const msupLfQ=x=>x&&x.sa&&(x.sr||0)/x.sa>0.5?'e':'';   // 3.30.1: 여객 자료 있는 편 공급석의 절반 넘게 기종 정보 없이 추정
const msupTyR=x=>x&&x.fn?x.fr/x.fn:0,msupTyL=x=>{const r=msupTyR(x);return r>=.995?tL('실제 기종','Actual type'):r>0?tL(`일부 추정 · 실제 기종 ${Math.min(99,Math.max(1,Math.round(r*100)))}%`,`Partly estimated · actual type ${Math.min(99,Math.max(1,Math.round(r*100)))}%`):tL('추정','Estimated');};   // 3.186.1: 실제 기종으로 좌석을 계산한 편의 비율
const msupLf=x=>x&&msupOkA(x)&&x.sa?x.p/x.sa*100:NaN;
const msupLfTd=(v,d)=>`<td class="${isFinite(v)?(v>100?'':v>=85?'pos':v<60?'neg':''):''}"${isFinite(v)&&v>100?` title=\"${tL('공급석이 추정이라 실제 좌석보다 적게 계산되었습니다. 아래 「기번 · 좌석 배치표」에 이 항공사의 기종 좌석을 입력하면 맞춰집니다.','Seats are estimated and came out lower than actual. Enter the seats for this airline and type in the seat table below.')}\"`:''}>${isFinite(v)?v.toFixed(1)+'%':'–'}${isFinite(v)&&v>100?'<br><small class="neg">좌석 확인</small>':''}${isFinite(d)?`<br><small>${d>0?'+':''}${d.toFixed(1)}%p</small>`:''}</td>`;
function msupAdd(x,r){x.f+=r.f;if(r.dom||r.io==='D')x.fd+=r.f;else x.fa+=r.f;x.c+=r.c;x.s+=r.s;x.n++;x.dd[r.d]=1;if(r.p!=null)x.na++;if(r.A){x.p+=r.p;x.pa++;x.sa+=r.s;x.pd[r.d]=1;if(MSUP_RGH.has(r.e))x.sr=(x.sr||0)+r.s;}{const n=r.f-(r.fx||0);x.fn=(x.fn||0)+n;x.fr=(x.fr||0)+Math.min(n,r.rt||0);}if(r.fx)x.fx=(x.fx||0)+r.fx;for(const t in r.t)x.t[t]=(x.t[t]||0)+r.t[t];x.al[r.al]=(x.al[r.al]||0)+r.f;x.rk[r.key]=(x.rk[r.key]||0)+r.f;}
const msupTop=(o,n)=>Object.keys(o).sort((a,b)=>o[b]-o[a]).slice(0,n||3);
/* 화면 */
function supOpen(){if(!DPX.list){dpxLoad().then(()=>{if(!$('pSup').hidden)supRender();});}if(!MK.d&&!MK.busy){try{mkLoad();}catch(e){}}supRender();if(!MSUP.idx&&!MSUP.busy)msupLoad(false).then(supRender);else if(Date.now()-MSUP.at>15*60e3)msupLoad(false).then(supRender);
  if(!MK.d){const w=setInterval(()=>{if(MK.d||$('pSup').hidden){clearInterval(w);if(MK.d&&!$('pSup').hidden){MSUP.recAt=-1;supRender();}}},800);}}
function supCtl(){const opt=(v,t,s)=>`<option value="${esc(v)}"${s?' selected':''}>${esc(t)}</option>`,ds=msupDays();
  const al=msupAll(),a0=al[0]||'',a1=al[al.length-1]||'';['spFrom','spTo'].forEach(id=>{const e=$(id);e.min=a0;e.max=a1;});$('spFrom').value=MSUP.from||'';$('spTo').value=MSUP.to||'';$('spCustom').hidden=MSUP.days!=='c';$('spCmp').value=MSUP.cmp;{const w=$('spWd');if(w)w.checked=MSUP.wd!==false;}$('spSm').value=MSUP.sm;document.querySelectorAll('#spSmB button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===MSUP.sm)));$('spSmN').textContent={auto:tL('탑승률 있음. 탑승객 · 편수는 항공포털 실적, 공급석은 실시간 수집의 기종 좌석으로 계산합니다. 실적이 없는 날은 실시간 수집으로 채웁니다.','Load factor shown. Passengers and flights come from air portal results; seats are worked out from aircraft types in the live data. Days without results are filled from the live data.'),ap:tL('탑승률 있음. 항공포털 실적이 있는 날만 계산합니다.','Load factor shown. Only days with air portal results are counted.'),live:tL('탑승률 없음. 운항 편수 · 기종 · 공급석만 있고 탑승객 자료가 없습니다.','No load factor. Flights, aircraft types and seats only; there is no passenger data.')}[MSUP.sm];
  document.querySelectorAll('#spDays button').forEach(b=>b.setAttribute('aria-pressed',String(String(MSUP.days)===b.dataset.v)));
  document.querySelectorAll('#spSc button').forEach(b=>b.setAttribute('aria-pressed',String(MSUP.sc===b.dataset.v)));
  const R=msupRecs(),aps=[...new Set(R.map(r=>r.ap))].sort();$('spOrg').innerHTML=opt('','한국 공항 전체',!MSUP.org)+aps.map(c=>opt(c,`${c} ${(APT[c]||STN0[c]||[c])[0]}`,MSUP.org===c)).join('');
  $('spReg').innerHTML=opt('','전체 지역',!MSUP.reg)+MKREG.filter(r=>R.some(x=>x.reg===r)).map(r=>opt(r,r,MSUP.reg===r)).join('');
  $('spGrp').innerHTML=opt('','전체 항공사',!MSUP.grp)+['F','L','X'].map(g=>opt(g,MKGN[g],MSUP.grp===g)).join('');}
/* 3.30.4(S6-07): 탑승률 찾기 카드의 노선 목록 — 노선 상세 선택(MSUP.route)을 뺀 조건으로 따로 집계(조건 · 자료 버전 · 합쳐 보기가 바뀔 때만) */
function supLfBuild(R,cur,pre,nC,own){const rt={},rtP={},rtAl={},nQ=msupPN([...cur]),wk=v=>nQ?v/nQ*7:NaN;
  for(const r of R){const c=cur.has(r.d),p=pre.has(r.d);if((!c&&!p)||!msupPass(r,'route'))continue;if(c){msupAdd(rt[r.key]||(rt[r.key]=msupAcc()),r);const k=r.al+'|'+r.key;msupAdd(rtAl[k]||(rtAl[k]=msupAcc()),r);}if(p)msupAdd(rtP[r.key]||(rtP[r.key]=msupAcc()),r);}   // 3.30.5(S7-05): 두 기간이 겹치는 날은 양쪽에 모두 집계
  const A={};for(const kk in rtAl){const i2=kk.indexOf('|');(A[kk.slice(i2+1)]=A[kk.slice(i2+1)]||[]).push(kk.slice(0,i2));}
  return Object.keys(rt).map(k=>{const x=rt[k],p=rtP[k],[a,b]=k.split('-'),dom=msupKR(a)&&msupKR(b),o2=dom?b:(msupKR(a)?b:a),ak=(A[k]||[]).sort((u,v)=>(rtAl[v+'|'+k].p||0)-(rtAl[u+'|'+k].p||0)),lf=msupLf(x);
    return {k,nm:msupApN(o2),sub:dom?'국내':msupRegOf(o2,false),lf,dlf:(p&&isFinite(lf)&&isFinite(msupLf(p)))?lf-msupLf(p):NaN,p:msupOkA(x)?wk(x.p):NaN,own:!!x.al[own],q:msupLfQ(x),als:ak.map(al=>{const z=rtAl[al+'|'+k];return [al,msupAlN(al),msupLf(z),msupOkA(z)?wk(z.p):NaN,msupLfQ(z)];})};});}
/* 3.33.1(S21-04): 팀 공유를 받은 뒤 공급 동향이 열려 있고 좌석 지문이 바뀌었으면 바로 다시 그림 */
function supOnMerge(){try{const p=$('pSup');if(!p||p.hidden)return;if(msupSeatSig()!==MSUP.seatR)supRender();}catch(e){}}
/* 3.186.1: 항공포털 실적이 있는 날도 그날 실제 기종으로 좌석을 계산하도록, 화면을 먼저 보인 뒤 실시간 자료를 이어서 받음(최근 62일까지, 조회 조건마다 한 번) */
function msupTyLoad(ds,lk){if(MSUP.tyK===lk)return;MSUP.tyK=lk;const L=new Set((MSUP.idx&&MSUP.idx.days)||[]),u=[...new Set(ds)].filter(d=>L.has(d)&&!MSUP.c[d]).sort().slice(-62);if(!u.length)return;Promise.all(u.map(d=>msupLiveDay(d))).then(()=>{if(!$('pSup').hidden&&MSUP.qk===lk)supRender();},()=>{});}
function supRender(){const el=$('spBody');if(!el||$('pSup').hidden)return;MSUP.seatR=msupSeatSig();
  if(!MSUP.idx&&!MSUP.A.idx){el.innerHTML=`<div class="card"><p class="${MSUP.err?'neg':'msg'}">${MSUP.err?esc(MSUP.err):'최신 공급 자료를 받는 중…'}</p></div>`;$('spSrc').textContent='';return;}
  supCtl();const W=msupWin(),need=[...new Set(W.cur.concat(W.pre))];   // 3.30.6(S8-01): 선택 · 비교 기간이 겹치는 날은 한 번만
  const bk=(W.cur[0]||'')+'|'+(W.cur[W.cur.length-1]||'')+'|'+MSUP.cmp+'|'+MSUP.sm,lk=bk+'|'+need.length+'|'+(need[0]||'');MSUP.qk=lk;   // 3.30.8(S10-04): 지금 화면의 조회 키 — 앞 조회의 뒤 단계는 이 키가 같을 때만 진행

  if(msupNeedLoad(need)){
    /* 3.30.6: 직접 선택에서 시작일만 먼저 변경한 중간 상태처럼 새로 받을 월 자료가 36개를 넘으면 바로 받지 않고 확인을 받음(1년 + 전년 비교 = 24개는 그대로 조회) */
    const nm=new Set(need.filter(d=>msupUseA(d)&&!MSUP.A.d[d]&&!msupGap(d)).map(d=>d.slice(0,7))).size;
    if(nm>36&&MSUP.bigOk!==bk){el.innerHTML=`<div class="card" id="spBig"><p class="msg"><b>조회 기간 확인</b> · ${esc(W.cur[0]||'')} ~ ${esc(W.cur[W.cur.length-1]||'')}(${W.cur.length}일)${W.pre.length?' · 비교 기간 포함':''} — 월 자료 ${nm}개를 새로 받습니다. 시작일과 끝 날을 모두 입력한 후 조회하세요.</p><p><button class="btn" id="spBigGo">이 기간 조회</button></p></div>`;$('spBigGo').onclick=()=>{MSUP.bigOk=bk;supRender();};return;}
    /* 3.30.7(S9-02): 받는 중 표시는 조회 조건별(lk) — 기간 · 비교 · 보기를 변경하면 앞 조건의 요청이 끝나기를 기다리지 않고 새 조건을 바로 받기 시작(같은 달 · 날 요청은 같이 씀). 앞 요청이 늦게 끝나도 새 조건의 표시를 풀지 않음 */
    if(MSUP.loadingW!==lk){MSUP.loadingW=lk;const fin=()=>{if(MSUP.loadingW===lk)MSUP.loadingW=0;if(!$('pSup').hidden&&MSUP.qk===lk)supRender();};msupEnsure(need,lk).then(fin,fin);}el.innerHTML=`<div class="card"><p class="msg">항공포털 실적 ${esc(W.cur[0]||'')} ~ ${esc(W.cur[W.cur.length-1]||'')}${W.pre.length?' · 비교 기간':''} 자료를 받는 중…(1년이면 몇 초 걸립니다)</p></div>`;return;}
  msupTyLoad(need,lk);
  /* 3.30.4(S6-12) · 3.30.6(S8-03): 자료가 없는 날은 기간에서 빼고, 항공포털 대신 실시간 수집으로 채운 날과 함께 사유(목록 누락 · 수신 실패 · 날짜 누락)를 알림 — 주간 값의 일수는 자료가 있는 날만 */
  const nSel=W.cur.length+(W.xc||[]).length,uC=msupSrcCnt(W.cur,W.xc),uP=msupSrcCnt(W.pre),gapM=Object.keys(Object.assign({},uC.gm,uP.gm)).sort(),noneM=gapM.filter(m=>msupANone(m)),failM=gapM.filter(m=>!msupANone(m)),wTx=o=>Object.keys(o).map(k=>i18nMsgL(MSUP_WHY[k])+' '+o[k]+tL('일',' days')).join(' · ');
  W.cur=uC.ok;W.pre=uP.ok;W.curAll=W.cur;W.preAll=W.pre;
  /* 3.32.0: 자료가 빠진 날이 있거나 두 기간의 날 수가 다르면 요일 구성을 맞춤(「요일 맞춤」 끄면 전과 같음) — 주간 값 · 증감 · 표는 맞춘 날 기준, 일별 추이는 자료가 있는 날 모두 */
  /* 3.32.1(S19-03): 기간 안에 빠진 날(자료 있는 날의 첫날 ~ 끝날 달력 일수 > 날 수)도 맞춤 조건 — 최근 N일은 자료 있는 N개 날짜를 선택해 양쪽 날 수가 같아도 요일 구성이 다를 수 있음
     3.32.1(S19-01): 맞추면 한쪽이 0일이 되는 경우(공통 요일 없음)는 맞추지 않고 안내 — 일별 추이 · 선택 기간 값은 그대로 */
  const wdGap=a=>{if(a.length<2)return false;let lo=1e9,hi=-1e9;for(const d of a){const n=dnum(d);if(n<lo)lo=n;if(n>hi)hi=n;}return hi-lo+1>a.length;};
  let wdM=null,wdNo=false;if(MSUP.wd!==false&&W.cur.length&&W.pre.length&&(uC.X||uP.X||W.cur.length!==W.pre.length||wdGap(W.cur)||wdGap(W.pre))){const k=MSUP.cmp==='yoy'?364:Math.max(7,Math.round((dnum(W.cur[0])-dnum(W.pre[0]))/7)*7),M2=msupWdMatch(W.cur,W.pre,k);if(M2.dc.length||M2.dp.length){if(M2.cur.length&&M2.pre.length){wdM=M2;W.cur=M2.cur;W.pre=M2.pre;}else wdNo=true;}}
  const wdTx=wdNo?`<p class="msg mknote" id="spWdN"><b>요일 맞춤 안 함</b> · 두 기간에 같은 요일의 자료가 없어 요일을 맞출 수 없습니다 — 각 기간의 자료가 있는 날을 모두 쓰며, 비교 기간과의 증감은 참고용입니다.</p>`:wdM?`<p class="msg mknote" id="spWdN"><b>요일 맞춤</b> · ${tL('자료가 누락된 날이 있어 두 기간을 같은 요일 구성으로 맞췄습니다 — 선택 기간','some days have no data, so both periods were aligned to the same weekdays — selected')} ${W.cur.length}${tL('일',' days')}${wdM.dc.length?` (${tL(wdM.dc.length+'일 뺌',wdM.dc.length+' removed')} — ${esc(wdM.dc.slice(0,5).join(' · '))}${wdM.dc.length>5?tL(' 외 '+(wdM.dc.length-5)+'일',' and '+(wdM.dc.length-5)+' more'):''})`:''} · ${tL('비교 기간','comparison')} ${W.pre.length}${tL('일',' days')}${wdM.dp.length?` (${tL(wdM.dp.length+'일 뺌',wdM.dp.length+' removed')})`:''}. ${tL('주간 값 · 증감 · 표는 맞춘 날 기준이고, 일별 추이에는 자료가 있는 날을 모두 그립니다. 「요일 맞춤」을 끄면 각 기간의 자료가 있는 날을 모두 사용합니다.','Weekly values, changes and tables use the aligned days; the daily trend shows every day with data. Turn off "Align weekdays" to use all days with data.')}</p>`:'';
  const uTx=(u,lb,dates)=>(u.S||u.X)?` · ${lb}: ${[u.S?tL(`실시간 수집으로 대체 ${u.S}일(${wTx(u.sw)})`,`${u.S} days replaced by live data (${wTx(u.sw)})`):'',u.X?`${tL('제외 '+u.X+'일',u.X+' days excluded')} (${wTx(u.xw)}${u.xl?tL(` · 이 중 실시간 수집 수신 실패 ${u.xl}일`,` · ${u.xl} of them live reception failed`):''}${dates?' — '+esc(u.xd.slice(0,5).join(' · '))+(u.xd.length>5?tL(' 외 '+(u.xd.length-5)+'일',' and '+(u.xd.length-5)+' more'):''):''})`:''].filter(Boolean).join(' · ')}`:'';
  const missTxt=((uC.S||uC.X||uP.S||uP.X)?`<p class="msg mknote" id="spMiss"><b>자료 대체 · 제외</b>${uTx(uC,tL('선택 기간','selected period'),1)}${uTx(uP,tL('비교 기간','comparison period'),0)}${failM.length?tL(` · 받지 못한 달 ${esc(failM.join(' · '))}(「새로 불러오기」로 다시 시도)`,` · months not received ${esc(failM.join(' · '))} (reload to try again)`):''}${noneM.length?tL(` · 수집 목록에 없는 달 ${esc(noneM.join(' · '))}`,` · months not in the collection list ${esc(noneM.join(' · '))}`):''} — ${uC.S||uP.S?tL('대체한 날은 실시간 수집 기준(여객 수 없음 · 실제 기종 좌석)이며, ','replaced days use live data (no passenger figures, seats of the actual type), '):''}${MSUP.sm==='ap'&&(uC.X||uP.X)?tL('「실적만」 보기에서는 실시간 수집으로 대체하지 않으며, ','"Results only" does not use live data, '):''}${tL('주간 값은 자료가 있는 날 기준이고, ','weekly values are based on days with data, and ')}${wdM?tL('증감은 아래 요일 맞춤 기준입니다','changes follow the weekday alignment below'):wdNo?tL('증감은 참고용입니다(아래 안내)','changes are for reference only (see below)'):MSUP.wd===false&&uC.ok.length!==uP.ok.length?tL('「요일 맞춤」이 꺼져 있어 비교 기간의 날 수가 다르면 증감은 참고용입니다','because weekday alignment is off, changes are for reference only if the number of days differs'):tL('비교 기간의 날 수가 다르면 증감은 참고용입니다','changes are for reference only if the number of days in the comparison period differs')}.</p>`:'')+wdTx;
  const R=msupRecs(),cur=new Set(W.cur),pre=new Set(W.pre),nC=W.cur.length,nP=W.pre.length,nCq=msupPN(W.cur),nPq=msupPN(W.pre),wk=(v,n)=>n?v/n*7:NaN;
  const I=MSUP.A.idx,L=(MSUP.idx&&MSUP.idx.days)||[],aps=[...new Set(R.filter(r=>cur.has(r.d)).map(r=>r.ap))].sort();
  /* 3.30.6(S8-03): 출처는 수집 범위가 아니라 선택 기간에 실제로 쓴 자료 기준 */
  const useTx=[uC.A?tL(`항공포털 실적 ${uC.A}일(운항 · 여객, 공급석 추정)`,`Air Portal ${uC.A} days (flights, passengers; seats estimated)`):'',uC.L+uC.S?tL(`실시간 수집 ${uC.L+uC.S}일(기종 · 결항, 공동운항은 1편으로 묶음${uC.S?` · 이 중 항공포털 대체 ${uC.S}일`:''})`,`live collection ${uC.L+uC.S} days (types, cancellations; codeshares grouped${uC.S?`; ${uC.S} days replaced by Air Portal`:''})`):''].filter(Boolean).join(' + '),holdTx=[I&&MSUP.sm!=='live'?`${tL('항공포털','Air Portal')} ${I.from} ~ ${I.to}`:'',L.length&&MSUP.sm!=='ap'?`${tL('실시간 수집','live collection')} ${L[0]} ~ ${L[L.length-1]}`:''].filter(Boolean).join(' · ');
  $('spSrc').textContent=`${tL(`자료(선택 기간 ${nSel}일)`,`Data (selected ${nSel} days)`)}: ${(useTx||tL('없음','none'))+(uC.X?tL(` + 제외 ${uC.X}일`,` + ${uC.X} days excluded`):'')}${holdTx?tL(' · 보유 범위 ',' · available ')+holdTx:''}${aps.length?tL(' · 공항 ',' · airports ')+aps.join(' · '):''}${MSUP.idx?tL(' · 마지막 갱신 ',' · last updated ')+(MSUP.idx.upd||''):''}`;
  if(!nC){el.innerHTML='<div class="card"><p class="msg">선택한 기간에 자료가 없습니다.</p>'+missTxt+'</div>';return;}
  const ds=MSUP.cmp==='yoy'||!nP?W.curAll:W.preAll.concat(W.curAll);   // 일별 추이에 그릴 날짜
  const T=msupAcc(),P=msupAcc(),byD={},reg={},regP={},al={},alP={},rt={},rtP={},rtAl={},rtAlP={},own=(()=>{try{return frOwn();}catch(e){return 'TW';}})();
  for(const r of R){const c=cur.has(r.d),p=pre.has(r.d);
    if(msupPass(r,'route')){const z=byD[r.d]||(byD[r.d]={F:0,L:0,X:0,f:0,s:0,c:0});z[r.g]+=r.s;z.f+=r.f;z.s+=r.s;z.c+=r.c;}
    if((!c&&!p)||!msupPass(r))continue;
    if(c){msupAdd(T,r);msupAdd(reg[r.reg]||(reg[r.reg]=msupAcc()),r);msupAdd(al[r.al]||(al[r.al]=msupAcc()),r);msupAdd(rt[r.key]||(rt[r.key]=msupAcc()),r);const k=r.al+'|'+r.key;msupAdd(rtAl[k]||(rtAl[k]=msupAcc()),r);}
    /* 3.30.5(S7-05): 선택 · 비교 기간은 따로 판정 — 1년 + 52주 전 비교처럼 두 기간이 겹치는 날은 양쪽 합계에 모두 들어감 */
    if(p){msupAdd(P,r);msupAdd(regP[r.reg]||(regP[r.reg]=msupAcc()),r);msupAdd(alP[r.al]||(alP[r.al]=msupAcc()),r);msupAdd(rtP[r.key]||(rtP[r.key]=msupAcc()),r);const k=r.al+'|'+r.key;msupAdd(rtAlP[k]||(rtAlP[k]=msupAcc()),r);}}
  const dl=(a,b)=>nP&&b>0?mkDTxt((wk(a,nC)/wk(b,nP)-1)*100):'<span class="mkd">–</span>',cmpN=nP?(MSUP.cmp==='yoy'?tL('전년 같은 기간','the same period last year'):tL(`앞 ${nP}일`,`the previous ${nP} days`)):tL('비교 자료 없음','no comparison data');
  const ownS=al[own]?al[own].s:0,ownSP=alP[own]?alP[own].s:0,nRt=Object.keys(rt).length,nAl=Object.keys(al).length;
  const kp=(lb,v,d,note)=>`<div class="kpi"${(()=>{const t=typeof kdTip==='function'?kdTip(lb.replace(/\([A-Z0-9]{2}\)/,'')):'';return t?` title="${esc(t)}"`:'';})()}><span>${lb}</span><b>${v}</b><small>${d} <i>${note==null?cmpN:note}</i></small></div>`;
  const allA=msupOkA(T),allAP=msupOkA(P),TDc=msupDc(T),lf=allA&&T.sa?T.p/T.sa*100:NaN,lfP=allAP&&P.sa?P.p/P.sa*100:NaN;   // 여객 수가 있는 날짜가 90% 이상이면 표시, 탑승률은 탑승객이 있는 편의 공급석으로 나눔
  const velaNo=typeof SD_CO!=='undefined'&&!!SD_CO&&!al[own];   /* 3.185.2: 가상 항공사 사이트는 실제 시장 자료에 자사가 없음 — 0.0%가 아니라 「–」 */
  const lateTx=nCq<nC?tL(` · 탑승객 · 탑승률은 항공포털 여객이 있는 ${msupPTo()}까지 ${nCq}일 기준(그 뒤 ${nC-nCq}일은 운항 · 공급석에만 반영)`,` · passengers and load factor use the ${nCq} days to ${msupPTo()} with Air Portal data (the ${nC-nCq} later days count only in flights and seats)`):'';
  let h=`<div class="kpis mkk spk">${kp('주간 운항(편, 출발+도착)',mkFmt(wk(T.f,nC)),dl(T.f,P.f))}${kp('주간 공급석(추정)',mkFmt(wk(T.s,nC)),dl(T.s,P.s))}${allA?kp('주간 탑승객(실적)',mkFmt(wk(T.p,nCq)),allAP&&P.p>0?mkDTxt((wk(T.p,nCq)/wk(P.p,nPq)-1)*100):'<span class="mkd">–</span>')+kp('탑승률(추정)',isFinite(lf)?lf.toFixed(1)+'%':'–',isFinite(lfP)?mkDTxt(lf-lfP,1):'<span class="mkd">–</span>'):T.na===T.n?kp('주간 탑승객(실적)','–','<span class="mkd">–</span>','항공포털 원자료에 이 기간 여객 수가 없음')+kp('결항률','–','<span class="mkd">–</span>','항공포털 기간은 결항 자료 없음'):kp('결항률',T.f+T.c?((T.c/(T.f+T.c))*100).toFixed(1)+'%':'–',nP&&P.f+P.c?mkDTxt((T.c/(T.f+T.c)-P.c/(P.f+P.c))*100,1):'<span class="mkd">–</span>')}${kp('운항 노선',mkFmt(nRt),'','')}${kp('운항 항공사',mkFmt(nAl),'','')}${velaNo?kp(`자사(${esc(own)}) 공급 점유`,'–','<span class="mkd">–</span>',tL('가상 항공사라 시장 자료에 없음','fictional airline, not in market data')):kp(`자사(${esc(own)}) 공급 점유`,T.s?(ownS/T.s*100).toFixed(1)+'%':'–',nP&&P.s&&T.s?mkDTxt((ownS/T.s-ownSP/P.s)*100,1):'<span class="mkd">–</span>')}</div>`;
  const fl=[MSUP.org&&('한국 공항 '+MSUP.org),MSUP.reg,MSUP.grp&&MKGN[MSUP.grp]].filter(Boolean);
  h+=missTxt;
  h+=`<p class="msg mknote">${fl.length?'<b>'+esc(fl.join(' · '))+'</b> · ':''}${W.cur[0]} ~ ${W.cur[nC-1]} (${tL(nC+'일',nC+' days')}) · ${tL('주간 값 = 합계 ÷ 일수 × 7 · 비교: ','weekly value = total ÷ days × 7 · compared with ')}${cmpN}${MSUP.route?` · <b>노선 ${esc(MSUP.route)}</b> <button class="btn sm" id="spRtX">노선 선택 해제</button>`:''}${tL(` · 항공포털에는 공급석이 없어 실시간 수집의 기종 좌석으로 계산합니다(실제 기종으로 계산한 편 ${Math.round(msupTyR(T)*100)}%, 나머지는 같은 항공사 · 노선의 최근 평균 등으로 추정)`,` · The air portal has no seat data, so seats are worked out from aircraft types in the live data (actual type for ${Math.round(msupTyR(T)*100)}% of flights; the rest use recent averages for the same airline and route)`)}${allA?tL(` · 탑승률 = 항공포털 탑승객 ÷ 공급석(탑승객 자료가 있는 편 기준) · 자료가 있는 ${TDc.all}일 가운데 탑승객 자료가 있는 날 ${TDc.pax}일`,` · Load factor = air portal passengers ÷ seats (flights with passenger data) · passenger data on ${TDc.pax} of ${TDc.all} days`)+lateTx:TDc.pax?tL(` · 자료가 있는 ${TDc.all}일 가운데 탑승객 자료가 있는 날 ${TDc.pax}일(90% 미만이라 탑승객 · 탑승률은 표시하지 않음)`,` · passenger data on ${TDc.pax} of ${TDc.all} days (under 90%, so passengers and load factor are not shown)`):''}</p>`;
  if(MSUP.sm==='live')h+=`<p class="mkest"><b>${tL('탑승객 자료 없음','No passenger data')}</b> ${tL('「최신 운항만」에는 탑승객 자료가 없어 탑승률이 표시되지 않습니다. 탑승률은 「실적 + 최신 운항」이나 「실적만」에서 확인하세요.','"Latest flights only" has no passenger data, so no load factor is shown. Choose "Results + latest flights" or "Results only" to see it.')}</p>`;
  h+=`<div id="spLfW"></div><div class="card mkwide" id="spRd" ${MSUP.route?'':'hidden'}></div>`;
  {const DA=msupDataAlerts();if(DA.some(x=>x.k==='stale'))h+=`<p class="mkest"><b>자료 갱신 확인</b> ${DA.find(x=>x.k==='stale').t}</p>`;if(DA.some(x=>x.k==='month'))h+=`<p class="mkest"><b>월 1회 자료 대조</b> 이번 달 대조 확인 전입니다. 맨 아래 「자료 대조」 표에서 확인 후 「이번 달 대조 확인 완료」를 누르세요. <button class="btn sm" id="spGoCmp">자료 대조로 이동</button></p>`;}
  if(msupAll().length<14)h+=`<p class="mkest"><b>자료 쌓는 중</b> 「앞 기간 대비」 증감은 2주 이상 쌓이면 의미가 생깁니다.</p>`;
  h+=msupAlertBox();
  h+=dpxCard();
  // 일별 추이
  h+=`<div class="mkgrid"><div class="card mkwide"><h3>${ds.length>120?'주별':'일별'} 공급 추이 <small>${MSUP.cmp==='yoy'||!nP?'선택 기간':'앞 기간(흐리게) · 선택 기간(진하게)'} · 공급석(국적 FSC · 국적 LCC · 외항사)${ds.length>120?' · 한 막대 = 1주 합계':''}</small></h3><div class="cv" id="spDay"></div><div class="lgd">${['F','L','X'].map(g=>`<span><i class="sw" style="background:${MKGC[g]}"></i>${MKGN[g]}</span>`).join('')}</div></div>`;
  // 지역별
  const regs=MKREG.filter(r=>reg[r]&&reg[r].s>0).sort((a,b)=>reg[b].s-reg[a].s),rMx=regs.length?reg[regs[0]].s:1;
  h+=`<div class="card"><h3>지역별 공급 <small>주간 공급석 · 점유 · ${cmpN} 대비 — 누르면 해당 지역만 표시</small></h3><div class="mkhb">${regs.map(r=>{const x=reg[r],p=regP[r]||msupAcc();return `<button class="mkhr${MSUP.reg===r?' on':''}" data-spreg="${esc(r)}"><span class="l">${esc(r)}</span><span class="t"><i style="width:${(x.s/rMx*100).toFixed(1)}%"></i></span><span class="v">${mkM(wk(x.s,nC))}</span><span class="v2">${(x.s/(T.s||1)*100).toFixed(1)}%</span><span class="v2">${mkFmt(wk(x.f,nC))}편</span>${dl(x.s,p.s)}</button>`;}).join('')||'<p class="msg">자료 없음</p>'}</div><div class="mkhh"><span></span><span></span><span>공급석/주</span><span>점유</span><span>운항/주</span><span>증감</span></div></div>`;
  // 항공사 순위
  const als=Object.keys(al).sort((a,b)=>al[b].s-al[a].s).slice(0,15),aMx=als.length?al[als[0]].s:1;
  h+=`<div class="card"><h3>항공사별 공급 상위 15 <small>주간 공급석 · 점유 · 운항(출발+도착) · ${cmpN} 대비 · 막대에 마우스를 올리면 주요 기종</small></h3><div class="mkhb">${als.map(a=>{const x=al[a],p=alP[a]||msupAcc(),g=msupGrp(a);return `<div class="mkhr spar${msupIsOwn(a)?' own':''}" title="주요 기종: ${esc(msupTop(x.t,4).map(t=>t+' '+x.t[t]).join(', ')||'자료 없음')}"><span class="l"><b class="mono">${esc(a)}</b> ${esc(msupAlN(a))}${msupIsOwn(a)?' <span class="mkown">자사</span>':''}</span><span class="t"><i style="width:${(x.s/aMx*100).toFixed(1)}%;background:${MKGC[g]}"></i></span><span class="v">${mkM(wk(x.s,nC))}</span><span class="v2">${(x.s/(T.s||1)*100).toFixed(1)}%</span><span class="v2">${mkFmt(wk(x.f,nC))}편</span>${dl(x.s,p.s)}</div>`;}).join('')||'<p class="msg">자료 없음</p>'}</div><div class="mkhh"><span></span><span></span><span>공급석/주</span><span>점유</span><span>운항/주</span><span>증감</span></div></div>`;
  // 자사 노선 경쟁 현황
  {const mine=Object.keys(rt).filter(k=>rtAl[own+'|'+k]).sort((a,b)=>rt[b].s-rt[a].s);
   h+=`<div class="card mkwide"><h3>자사 노선 경쟁 현황 <small>자사(${esc(own)})가 운항하는 노선의 주간 운항 · 공급 점유와 경쟁사 · ${cmpN} 대비 경쟁사 공급 변화 · 누르면 해당 노선만 표시</small></h3>${mine.length?`<div class="tscroll"><table class="spt spown"><tr><th>노선</th><th>도착 도시</th><th>자사 운항/주<br><small>출발+도착</small></th><th>자사 공급 점유</th><th>경쟁사(운항/주)</th><th>경쟁사 공급 변화</th><th>노선 전체 공급/주</th></tr>${mine.map(k=>{const x=rt[k],m=rtAl[own+'|'+k],oth=Object.keys(x.al).filter(a=>a!==own).sort((a,b)=>x.al[b]-x.al[a]),cs=x.s-m.s,cp=rtP[k]?(rtP[k].s-((rtAlP[own+'|'+k]||{s:0}).s)):0,ch=nP&&cp>0?(wk(cs,nC)/wk(cp,nP)-1)*100:NaN,[a1,b1]=k.split('-'),o2=msupKR(a1)&&!msupKR(b1)?b1:msupKR(b1)&&!msupKR(a1)?a1:b1;
     return `<tr data-sprt="${esc(k)}"><td class="c mono">${esc(k)}</td><td class="l">${esc(msupApN(o2))}</td><td>${mkFmt(wk(m.f,nC))}<br><small>출발 ${mkFmt(wk(m.fd,nC))} · 도착 ${mkFmt(wk(m.fa,nC))}</small></td><td><b>${x.s?(m.s/x.s*100).toFixed(0)+'%':'–'}</b></td><td class="l"><small>${oth.slice(0,4).map(a=>`<span class="nwr">${esc(a)} ${mkFmt(wk(x.al[a],nC))}</span>`).join(' · ')||'단독 운항'}</small></td><td>${isFinite(ch)?`<span class="${ch>=10?'ngc':ch<=-10?'okc':''}">${ch>=0?'+':''}${ch.toFixed(0)}%</span>`:'–'}</td><td>${mkFmt(wk(x.s,nC))}</td></tr>`;}).join('')}</table></div><p class="msg">경쟁사 공급이 10% 넘게 늘면 빨강(경쟁 심화), 10% 넘게 줄면 초록입니다.</p>`:'<p class="msg">선택한 범위에 자사 운항 노선이 없습니다.</p>'}</div>`;}
  // 증편 · 감편 · 신규 · 중단(항공사 × 노선)
  {const ks=new Set([...Object.keys(rtAl),...Object.keys(rtAlP)]),L=[];if(nP)for(const k of ks){const c=rtAl[k],p=rtAlP[k],wc=c?wk(c.f,nC):0,wp=p?wk(p.f,nP):0,d=wc-wp;if(Math.abs(d)>=3||(!p&&c&&(wc>=2||nP>=3))||(!c&&wp>=2))L.push({k,wc,wp,d,f0:c?Object.keys(c.dd).sort()[0]:'',typ:!p?'신규':!c?'중단':d>0?'증편':'감편'});}
   const up0=L.filter(x=>x.d>0).sort((a,b)=>b.d-a.d),dn=L.filter(x=>x.d<0).sort((a,b)=>a.d-b.d).slice(0,10),up=up0.slice(0,10).concat(up0.slice(10).filter(x=>x.typ==='신규').slice(0,10));
   const li=x=>{const [a,rk]=x.k.split('|');return `<tr data-sprt="${esc(rk)}" class="${msupIsOwn(a)?'own':''}"><td class="l" title="${esc(msupAlN(a))}"><b class="mono">${esc(a)}</b> <span class="aln">${esc(msupAlN(a))}</span></td><td class="c mono">${esc(rk)}</td><td class="c"><span class="sptag t${'신규증편감편중단'.indexOf(x.typ)/2}">${x.typ}</span>${x.typ==='신규'&&x.f0?`<small class="spf0">${x.f0.slice(5)}~</small>`:''}</td><td>${x.wp.toFixed(1)}</td><td>${x.wc.toFixed(1)}</td><td class="${x.d>0?'okc':'ngc'}">${x.d>0?'+':''}${x.d.toFixed(1)}</td></tr>`;};
   const tb=a=>a.length?`<div class="tscroll"><table class="spt"><tr><th>항공사</th><th>노선</th><th>구분</th><th>앞 기간/주</th><th>지금/주</th><th>차이</th></tr>${a.map(li).join('')}</table></div>`:'<p class="msg">없음</p>';
   h+=`<div class="card mkwide" id="spChg"><h3>증편 · 감편 · 신규 · 중단 <small>항공사 × 노선 · 주간 운항(출발+도착)이 ${cmpN}보다 3편 넘게 변동된 노선과 신규 · 운항 중단 노선 · 신규는 앞 기간에 한 편도 없던 곳(편수가 적어도 표시, 옆 날짜 = 첫 운항일) · 누르면 해당 노선만 표시</small></h3>${nP?`<div class="mkrc2"><div><h4 class="mkh4">늘어난 곳 · 신규</h4>${tb(up)}</div><div><h4 class="mkh4">줄어든 곳 · 중단</h4>${tb(dn)}</div></div>`:'<p class="msg">비교할 앞 기간 자료가 아직 없습니다(선택 기간만큼의 날짜가 더 쌓이면 표시됩니다).</p>'}</div>`;}
  // 결항 많은 노선
  {const cx=Object.keys(rt).filter(k=>rt[k].c>0).sort((a,b)=>rt[b].c-rt[a].c).slice(0,8);
   h+=`<div class="card"><h3>결항이 많은 노선 <small>선택 기간 결항 편수 · 결항률 · 실시간 수집 기간만(항공포털 실적에는 결항이 없음)</small></h3>${cx.length?`<div class="mkhb">${cx.map(k=>{const x=rt[k],[a1,b1]=k.split('-');return `<button class="mkcr" data-sprt2="${esc(k)}"><span class="l"><b class="mono">${esc(k)}</b> ${esc(msupApN(msupKR(a1)&&!msupKR(b1)?b1:b1))}</span><span class="t"><i class="dn" style="width:${(x.c/rt[cx[0]].c*100).toFixed(1)}%"></i></span><span class="v">${x.c}편</span><span class="mkd">${((x.c/(x.f+x.c))*100).toFixed(1)}%</span></button>`;}).join('')}</div>`:'<p class="msg">결항 없음</p>'}</div>`;}
  // 기종 구성
  {const ty=msupTop(T.t,12),all=Object.values(T.t).reduce((s,v)=>s+v,0);
   h+=`<div class="card"><h3>기종 구성 <small>실시간 수집 기간의 인천공항 편(기종 자료가 있는 편) · 운항 편수 기준</small></h3>${ty.length?`<div class="mkhb">${ty.map(t=>`<div class="mkcr"><span class="l"><b class="mono">${esc(t)}</b> <small>${MSUP_TS[t]?MSUP_TS[t]+'석':'좌석 미상'}</small></span><span class="t"><i style="width:${(T.t[t]/T.t[ty[0]]*100).toFixed(1)}%;background:#257de0"></i></span><span class="v">${mkFmt(wk(T.t[t],nC))}편/주</span><span class="mkd">${(T.t[t]/all*100).toFixed(1)}%</span></div>`).join('')}</div>`:'<p class="msg">기종 자료가 있는 편이 없습니다(인천공항 편만 기종이 옵니다).</p>'}</div>`;}
  // 노선 표
  h+=`<div class="card mkwide"><h3>노선별 공급 <small>노선을 누르면 해당 노선만 표시되고, 아래에 항공사별 상세가 표시됩니다</small><span class="mkfill"></span><label class="fld mkq"><input type="text" id="spQ" placeholder="노선 · 공항 · 도시 · 항공사 (예: NRT, ICN KIX, 7C)" value="${esc(MSUP.q)}"></label><button class="btn sm" id="spCsv">CSV 복사</button><button class="btn sm" id="spCsvF">노선표 CSV 다운로드</button><button class="btn sm" id="spRawF">원자료 CSV 다운로드</button></h3><div class="tscroll mkrt"><table id="spRtT"></table></div><div class="fields"><button class="btn sm" id="spMore">더 보기</button><span class="msg" id="spRtN"></span></div></div>`;
  h+=`<details class="card mkwide spreg" id="spRegD"${MSUP.regOpen?' open':''}><summary><h3>기번 · 좌석 배치표 <small>인천 자료의 기번(등록부호) · 기종별 좌석 — 좌석을 입력하면 공급석 계산에 반영</small></h3></summary><div id="spRegB"></div></details></div>`;
  h+=`<p class="msg">자료: 항공포털 날짜별 노선 실적(2006-12부터 어제까지, 여객이 있는 편만 · 화물기 제외)과 실시간 운항 수집(인천국제공항공사 · 한국공항공사 공공데이터, 15분마다)의 날짜별 요약. <b>운항 편수는 한국 공항 기준으로 출발과 도착을 모두 집계합니다(국제선 왕복 1회 = 2편, 예: 매일 5회 왕복이면 주 70편 = 출발 35 · 도착 35).</b> 국내선은 한 번만 집계합니다(출발 쪽). 국적 FSC = 대한항공 · 아시아나, 국적 LCC = 한국 국적 저비용 항공사(제주 · 진에어 · 트리니티 · 에어부산 · 에어서울 · 이스타 · 에어프레미아 · 에어로케이 · 파라타 등), 그 외는 모두 외항사. 공동운항은 항공포털에는 중복이 없고, 실시간 수집은 인천은 판매 편명을 제외하고 다른 공항은 같은 시각 · 탑승구 편을 한 편으로 묶습니다. 공급석은 추정치이며 좌석 배치는 항공사마다 다릅니다.</p>`;
  h+=msupCmpCard();
  el.innerHTML=h;
  {const g=$('spGoCmp');if(g)g.onclick=()=>{const d=$('spCmpBox');if(d){d.open=true;d.scrollIntoView({block:'start',behavior:'smooth'});}};const ok=$('spChkOk');if(ok)ok.onclick=()=>{DB.ui.spChk=msupYm();MSUP.cmpOpen=0;dirty();saveNow&&saveNow();supRender();};}
  MSUP.rows=Object.keys(rt).map(k=>{const x=rt[k],p=rtP[k],[a,b]=k.split('-'),dom=msupKR(a)&&msupKR(b),o2=dom?b:(msupKR(a)?b:a),ta=msupTop(x.al,1)[0]||'';
    return {k,nm:msupApN(o2),reg:dom?'국내':msupRegOf(o2,false),f:wk(x.f,nC),fd:wk(x.fd,nC),fa:wk(x.fa,nC),dom,s:wk(x.s,nC),c:x.c,sh:T.s?x.s/T.s*100:NaN,nal:Object.keys(x.al).length,top:ta,topS:x.f?x.al[ta]/x.f*100:NaN,ds:nP&&p&&p.s>0?(wk(x.s,nC)/wk(p.s,nP)-1)*100:NaN,ty:msupTop(x.t,2).join(' · '),own:!!x.al[own],p:msupOkA(x)?wk(x.p,nCq):NaN,lf:msupLf(x),dlf:(p&&isFinite(msupLf(x))&&isFinite(msupLf(p)))?msupLf(x)-msupLf(p):NaN,als:Object.keys(x.al).map(a=>a+' '+msupAlN(a)).join(' ')};});
  {const key=MSUP.sm+'|'+MSUP.days+'|'+MSUP.from+'|'+MSUP.to+'|'+MSUP.cmp+'|'+MSUP.sc+'|'+MSUP.org+'|'+MSUP.reg+'|'+MSUP.grp+'|'+W.cur.join(',')+'|'+W.pre.join(',')+'|'+MSUP.ver+'|'+(alMrgOn()?1:0)+'|'+msupSeatSig();
    if(!MSUP.lfR||MSUP.lfK!==key){MSUP.lfR=supLfBuild(R,cur,pre,nC,own);MSUP.lfK=key;}   // 3.30.4(S6-07): 찾기 카드는 노선 선택과 무관하게 조건 전체 노선
    const Wd=$('spLfW');if(Wd&&MSUP.sm!=='live'){   /* 최신 운항만 = 탑승객 자료가 없어 탑승률 표를 숨김 */ Wd.innerHTML=lfCard('sp',MSUP.lfR,MSUP.lq||'',MSUP.route,`${W.cur[0]} ~ ${W.cur[nC-1]} ${tL(`(${nC}일) · 탑승객 · 탑승률은 항공포털 실적이 있는 ${nCq}일 기준`,`(${nC} days) · passengers and load factor from ${nCq} days of Air Portal data`)}`,'/주');
      lfWire('sp',MSUP.lfR,v=>{MSUP.lq=v;},MSUP.route,k=>{MSUP.route=k;supRender();setTimeout(()=>{const d=$('spLf');if(d)d.scrollIntoView({block:'start',behavior:'smooth'});},50);});}}
  supRtTable();supChart(byD,ds,cur);supWire();if(MSUP.route)supRouteDetail(W,R);}
function supRtTable(){const t=$('spRtT');if(!t)return;const q=MSUP.q.trim().toUpperCase();const qs=q.split(/[\s,]+/).filter(Boolean);let R=(MSUP.rows||[]).filter(r=>{if(!qs.length)return true;const t=(r.k+' '+r.k.split('-').reverse().join('-')+' '+r.nm+' '+r.reg+' '+r.top+' '+(r.als||'')).toUpperCase();return qs.every(w=>t.indexOf(w)>=0);});
  const S=MSUP.sort,dr=MSUP.dir;R.sort((x,y)=>{const u=x[S],v=y[S];if(typeof u==='string')return dr*u.localeCompare(v);return dr*((isFinite(u)?u:-1e18)-(isFinite(v)?v:-1e18));});
  const H=[['k','노선'],['nm','도착 도시'],['reg','지역'],['lf','탑승률'],['p','탑승객/주'],['f','운항/주(출발+도착)'],['s','공급석/주'],['sh','점유'],['ds','공급 증감'],['nal','항공사'],['top','1위 항공사'],['ty','주요 기종'],['c','결항']];
  t.innerHTML='<tr>'+H.map(([k,n])=>`<th><button class="sortb" data-sps="${k}">${n}${MSUP.sort===k?(MSUP.dir<0?' ▼':' ▲'):''}</button></th>`).join('')+'</tr>'+R.slice(0,MSUP.lim).map(r=>`<tr class="${MSUP.route===r.k?'on':''}" data-sprt="${esc(r.k)}"><td class="mono">${esc(r.k)}${r.own?' <span class="mkown">자사</span>':''}</td><td class="l">${esc(r.nm)}</td><td class="c">${esc(r.reg)}</td>${msupLfTd(r.lf,r.dlf)}<td>${isFinite(r.p)?mkFmt(r.p):'–'}</td><td>${mkFmt(r.f)}${r.dom?'':`<br><small>출발 ${mkFmt(r.fd)} · 도착 ${mkFmt(r.fa)}</small>`}</td><td>${mkFmt(r.s)}</td><td>${isFinite(r.sh)?r.sh.toFixed(1)+'%':'–'}</td><td>${isFinite(r.ds)?mkDTxt(r.ds):'–'}</td><td>${r.nal}</td><td class="l"><span class="mono">${esc(r.top)}</span> ${esc(msupAlN(r.top))} ${isFinite(r.topS)?'<small>'+r.topS.toFixed(0)+'%</small>':''}</td><td class="l"><small>${esc(r.ty||'–')}</small></td><td>${r.c||''}</td></tr>`).join('');
  $('spRtN').textContent=`${Math.min(MSUP.lim,R.length).toLocaleString()} / ${R.length.toLocaleString()}개 노선`;$('spMore').hidden=R.length<=MSUP.lim;MSUP.view=R;}
function supChart(byD,ds,cur){const el=$('spDay');if(!el)return;
  if(ds.length>120){const B={},ord=[],cs=new Set();ds.forEach((d,i)=>{const w=ds[i-((i)%7)];if(!B[w]){B[w]={F:0,L:0,X:0,f:0,s:0,c:0};ord.push(w);}const z=byD[d];if(z)for(const k in B[w])B[w][k]+=z[k]||0;if(cur.has(d))cs.add(w);});byD=B;ds=ord;cur=cs;}const W=Math.max(320,el.clientWidth||900),Hh=210,L=60,R=10,Tp=10,B=26,iw=W-L-R,ih=Hh-Tp-B,mx=Math.max(1,...ds.map(d=>byD[d]?byD[d].s:0))*1.08,bw=iw/Math.max(1,ds.length);
  let s=`<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}">`;for(let g=0;g<=4;g++){const v=mx*g/4,yy=Tp+ih-v/mx*ih;s+=`<line class="gr${g===0?' ax':''}" x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}"/><text class="yl" x="${L-6}" y="${yy+4}">${mkM(v)}</text>`;}
  const every=Math.ceil(ds.length/Math.max(3,Math.min(14,Math.floor(iw/42)))),bwMax=Math.min(bw*.76,60);ds.forEach((d,i)=>{const z=byD[d],w=Math.max(2,bwMax),x=L+i*bw+(bw-w)/2,on=cur.has(d);let base=Tp+ih;if(z)['F','L','X'].forEach(g=>{const hh=z[g]/mx*ih;if(hh>0)s+=`<rect x="${x}" y="${base-hh}" width="${w}" height="${Math.max(0,hh-1)}" fill="${MKGC[g]}" opacity="${on?1:.35}"/>`;base-=hh;});
    if(i%every===0)s+=`<text class="xl" x="${x+w/2}" y="${Hh-8}">${d.slice(5).replace('-','/')}</text>`;s+=`<rect class="hit" x="${L+i*bw}" y="${Tp}" width="${bw}" height="${ih}" data-d="${d}"/>`;});
  s+='</svg>';el.innerHTML=s;el.querySelectorAll('.hit').forEach(r=>{r.addEventListener('mousemove',e=>{const d=r.dataset.d,z=byD[d];if(!z)return mkTip(e,`<b>${d}</b> 자료 없음`);mkTip(e,`<b>${d} (${'일월화수목금토'[new Date(d+'T00:00').getDay()]})</b><table>${['F','L','X'].map(g=>`<tr><td>${MKGN[g]}</td><td>${mkFmt(z[g])}석</td></tr>`).join('')}<tr><td>합계 공급석</td><td>${mkFmt(z.s)}</td></tr><tr><td>운항</td><td>${mkFmt(z.f)}편</td></tr><tr><td>결항</td><td>${z.c}편</td></tr></table>`);});r.addEventListener('mouseleave',mkTipX);});}
function supRouteDetail(W,R){const el=$('spRd');if(!el)return;el.hidden=false;const k=MSUP.route,cur=new Set(W.cur),A={},byD={};
  for(const r of R){if(r.key!==k||!cur.has(r.d)||!msupPass(r,'route'))continue;const z=A[r.al]||(A[r.al]=msupAcc());msupAdd(z,r);const y=byD[r.d]||(byD[r.d]={}),v=y[r.al]||(y[r.al]=[0,0]);v[r.dom||r.io==='D'?0:1]+=r.f;}
  const als=Object.keys(A).sort((a,b)=>A[b].s-A[a].s),ts=als.reduce((s,a)=>s+A[a].s,0),nC=W.cur.length,nCq=msupPN(W.cur),[a1,b1]=k.split('-');
  const dom1=msupKR(a1)&&msupKR(b1);let cols=W.cur,colN=dom1?'날짜별 운항(편)':'날짜별 운항(편, 한국 출발/도착)';if(nC>35){const B={};cols=[];W.cur.forEach((d,i)=>{const w=W.cur[i-i%7];if(!B[w]){B[w]={};cols.push(w);}const y=byD[d]||{};for(const a in y){const v=B[w][a]||(B[w][a]=[0,0]);v[0]+=y[a][0];v[1]+=y[a][1];}});for(const w of cols)byD[w]=B[w];colN='주별 운항(편, 표시 날짜부터 7일 합계 · 출발/도착)';}
  el.innerHTML=`<h3>노선 상세 — <span class="mono">${esc(k)}</span> ${esc(msupApN(msupKR(a1)&&!msupKR(b1)?b1:b1))} <small>${W.cur[0]} ~ ${W.cur[nC-1]} · 항공사별 · 날짜별 운항</small><span class="mkfill"></span><button class="btn sm" id="spRtX2">닫기</button></h3>
  <div class="tscroll"><table class="spt"><tr><th>항공사</th><th>구분</th><th>탑승률</th><th>탑승객/주</th><th>운항/주<br><small>출발+도착</small></th><th>한국 출발/주</th><th>한국 도착/주</th><th>공급석/주</th><th>좌석 근거</th><th>공급 점유</th><th>주요 기종</th><th>결항</th></tr>${als.map(a=>{const x=A[a],g=msupGrp(a);return `<tr class="${msupIsOwn(a)?'own':''}"><td class="l"><span class="mono">${esc(a)}</span> ${esc(msupAlN(a))}${msupIsOwn(a)?' <span class="mkown">자사</span>':''}</td><td class="c"><i class="mkdot" style="background:${MKGC[g]}"></i>${MKGN[g]}</td>${msupLfTd(msupLf(x))}<td>${msupOkA(x)?mkFmt(x.p/nCq*7):'–'}</td><td>${mkFmt(x.f/nC*7)}</td><td>${mkFmt(x.fd/nC*7)}</td><td>${mkFmt(x.fa/nC*7)}</td><td>${mkFmt(x.s/nC*7)}</td><td class="l"><small>${msupLfQ(x)?'≈ ':''}${msupTyL(x)}${x.fx?tL(` · 화물기 등 ${mkFmt(x.fx/nC*7)}편/주 제외`,` · ${mkFmt(x.fx/nC*7)} freighter flights a week excluded`):''}</small></td><td>${ts?(x.s/ts*100).toFixed(1)+'%':'–'}</td><td class="l"><small>${esc(msupTop(x.t,3).map(t=>t+' '+x.t[t]).join(' · ')||'–')}</small></td><td>${x.c||''}</td></tr>`;}).join('')}</table></div><p class="msg">공급석 = 운항 × 좌석. 좌석은 기번 · 기종의 좌석 배치(대한항공 · 아시아나 등은 항공사별 실제 배치, 「기번 · 좌석 배치표」에서 수정할 수 있음), 기종을 모르는 공항(김포 · 김해 · 제주 등)은 최근 실측 · 시장 자료의 편당 좌석으로 추정(≈). 항공포털 운항 편수에 섞인 화물기는 같은 날 실시간 여객 편과 비교해 공급석에서 제외합니다.</p>
  <h4 class="mkh4">${colN}</h4><div class="tscroll"><table class="spt spday"><tr><th>항공사</th>${cols.map(d=>`<th>${nC>35?d.slice(2).replace(/-/g,'/'):d.slice(5).replace('-','/')}</th>`).join('')}</tr>${als.map(a=>`<tr><td class="l mono">${esc(a)}</td>${cols.map(d=>{const v=(byD[d]||{})[a];return `<td class="c">${!v?'':dom1?v[0]+v[1]:v[0]+'/'+v[1]}</td>`;}).join('')}</tr>`).join('')}</table></div>`;
  $('spRtX2').onclick=()=>{MSUP.route=null;supRender();};}
function supWire(){const el=$('spBody'),pick=k=>{MSUP.route=MSUP.route===k?null:k;supRender();if(MSUP.route)setTimeout(()=>{const d=$('spRd');if(d)d.scrollIntoView({block:'start',behavior:'smooth'});},50);};
  el.querySelectorAll('[data-spreg]').forEach(b=>b.onclick=()=>{MSUP.reg=MSUP.reg===b.dataset.spreg?'':b.dataset.spreg;MSUP.route=null;supRender();});
  el.querySelectorAll('tr[data-sprt]').forEach(r=>{if(!r.closest('#spRtT'))r.onclick=()=>pick(r.dataset.sprt);});
  el.querySelectorAll('[data-sprt2]').forEach(b=>b.onclick=()=>pick(b.dataset.sprt2));
  const x=$('spRtX');if(x)x.onclick=()=>{MSUP.route=null;supRender();};
  $('spRtT').addEventListener('click',e=>{const s=e.target.closest('[data-sps]');if(s){const k=s.dataset.sps;if(MSUP.sort===k)MSUP.dir=-MSUP.dir;else{MSUP.sort=k;MSUP.dir=['k','nm','reg','top','ty'].includes(k)?1:-1;}supRtTable();return;}const r=e.target.closest('[data-sprt]');if(r)pick(r.dataset.sprt);});
  $('spQ').addEventListener('input',e=>{MSUP.q=e.target.value;MSUP.lim=40;supRtTable();});
  $('spMore').onclick=()=>{MSUP.lim+=60;supRtTable();};
  $('spCsvF').onclick=()=>{const R=MSUP.view||[],W=msupWin();msupDl(`공급동향_노선_${W.cur[0]}_${W.cur[W.cur.length-1]}.csv`,[['노선','도착 도시','지역','운항/주','공급석/주','점유(%)','공급 증감(%)','항공사 수','1위 항공사','주요 기종','결항','자사 운항']].concat(R.map(r=>[r.k,r.nm,r.reg,r.f.toFixed(1),Math.round(r.s),isFinite(r.sh)?r.sh.toFixed(1):'',isFinite(r.ds)?r.ds.toFixed(1):'',r.nal,r.top,r.ty,r.c,r.own?'Y':''])));};
  $('spRawF').onclick=msupRawCsv;
  dpxWire();
  const rd=$('spRegD');if(rd){if(rd.open)msupRegTbl();rd.addEventListener('toggle',()=>{MSUP.regOpen=rd.open?1:0;if(rd.open)msupRegTbl();});}
  const an=$('spAlN'),apn=$('spAlP');if(an)an.onchange=()=>{msupAlCfg().n=Math.max(1,+an.value||3);dirty();supRender();};if(apn)apn.onchange=()=>{msupAlCfg().p=Math.max(5,+apn.value||30);dirty();supRender();};
  $('spCsv').onclick=()=>{const R=MSUP.view||[];const t='노선\t도착 도시\t지역\t운항/주\t공급석/주\t점유(%)\t공급 증감(%)\t항공사 수\t1위 항공사\t주요 기종\t결항\n'+R.map(r=>[r.k,r.nm,r.reg,r.f.toFixed(1),Math.round(r.s),isFinite(r.sh)?r.sh.toFixed(1):'',isFinite(r.ds)?r.ds.toFixed(1):'',r.nal,r.top,r.ty,r.c].join('\t')).join('\n');
    navigator.clipboard.writeText(t).then(()=>{$('spRtN').textContent=`${R.length}개 노선을 복사했습니다. 엑셀에 붙여넣으세요.`;},()=>{$('spRtN').textContent='복사하지 못했습니다.';});};}
function supInit(){const set=(id,fn)=>$(id).addEventListener('change',e=>{fn(e.target.value);MSUP.lim=40;supRender();});
  set('spOrg',v=>{MSUP.org=v;MSUP.route=null;});set('spReg',v=>{MSUP.reg=v;MSUP.route=null;});set('spGrp',v=>{MSUP.grp=v;});
  set('spFrom',v=>{MSUP.from=v;if(MSUP.to<v)MSUP.to=v;});set('spTo',v=>{MSUP.to=v;if(MSUP.from>v)MSUP.from=v;});set('spCmp',v=>{MSUP.cmp=v;});{const w=$('spWd');if(w)w.onchange=()=>{MSUP.wd=w.checked;MSUP.lim=40;supRender();};}set('spSm',v=>{MSUP.sm=v;MSUP.ver++;MSUP.route=null;});document.querySelectorAll('#spSmB button').forEach(b=>b.onclick=()=>{const e=$('spSm');if(e.value===b.dataset.v)return;e.value=b.dataset.v;e.dispatchEvent(new Event('change',{bubbles:true}));});
  $('spDays').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;MSUP.days=b.dataset.v==='c'?'c':+b.dataset.v;if(MSUP.days==='c'){const ds=msupAll();MSUP.to=MSUP.to||ds[ds.length-1];MSUP.from=MSUP.from||ds[Math.max(0,ds.length-28)];}supRender();});
  $('spSc').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;MSUP.sc=b.dataset.v;MSUP.reg='';MSUP.route=null;supRender();});
  {const c=$('spMrg');if(c){c.checked=alMrgOn();c.onchange=()=>{alMrgSet(c.checked);const m=$('mkMrg');if(m)m.checked=c.checked;MK.d=null;MK.f=null;MK.lfR=null;MSUP.rec=null;MSUP.lfR=null;MSUP.ver++;supRender();};}}msupExRegLearn().then(()=>{});
  $('spReset').onclick=()=>{Object.assign(MSUP,{days:7,cmp:'prev',wd:true,sm:'auto',sc:'intl',org:'',reg:'',grp:'',q:'',route:null,lim:40});supRender();};
  $('spReload').onclick=async()=>{$('spSrc').textContent='받는 중…';MSUP.A.fail={};for(const d in MSUP.c)if(!MSUP.c[d].o)delete MSUP.c[d];await Promise.all([msupLoad(true),msupExRegLearn()]);supRender();};   // 3.30.8(S10-02): 화면 기간 밖이어도 통합 전 기번 수집에서 받지 못한 날을 바로 다시 받음   // 3.30.6(S8-02): 「새로 불러오기」는 받지 못한 달 · 날을 대기 없이 바로 다시 시도

  let rt=0;window.addEventListener('resize',()=>{if($('pSup').hidden||!MSUP.idx)return;clearTimeout(rt);rt=setTimeout(supRender,200);});}
/* 시장 분석 화면 위쪽 안내(최신 자료는 공급 동향 탭) */
function msupBanner(){const ds=msupDays(),n=ds.length;return `<div class="mksupbn"><div><b>이번 주 · 일별 최신 흐름은 「공급 동향(최신)」에서</b><span>항공포털 날짜별 실적(2006-12 ~ 어제)과 실시간 수집으로 보는 모든 항공사의 공급 — 주간 운항 · 공급석 · 증편 · 감편 · 자사 노선 경쟁 현황 · 탑승률 · 전년 비교</span></div><button class="btn pri sm" id="mkGoSup">공급 동향 열기 →</button></div>`;}
/* ── 주간 비교 · 경쟁사 증편 알림 · 기번 좌석표 · CSV ── */
const msupOwn=()=>{try{return frOwn();}catch(e){return 'TW';}};
function msupAlCfg(){const U=u();if(!U.spAl||typeof U.spAl!=='object')U.spAl={n:3,p:30};return U.spAl;}
/* 최근 7일(cur) · 앞 7일(pre) — 받은 날짜 기준. 14일이 안 되면 ok=false */
function msupWk(){const I=MSUP.A.idx;let ds=msupDays();if(I&&I.to&&ds.length&&dnum(ds[ds.length-1])-dnum(I.to)<=2)ds=ds.filter(d=>d<=I.to);const n=ds.length;if(n<14)return {ok:false,n,start:n?dstr(dnum(ds[0])+13):''};return {ok:true,n,cur:ds.slice(-7),pre:ds.slice(-14,-7)};}
function msupAlerts(scope){const W=msupWk();if(!W.ok)return [];const own=msupOwn(),R=msupRecs(),c=new Set(W.cur),p=new Set(W.pre),A={},mine=new Set(),cfg=msupAlCfg();
  for(const r of R){const ic=c.has(r.d),ip=p.has(r.d);if(!ic&&!ip)continue;if(scope&&!scope(r.key))continue;if(r.al===own){mine.add(r.key);continue;}const k=r.al+'|'+r.key,z=A[k]||(A[k]={c:0,p:0,cs:0,ps:0});if(ic){z.c+=r.f;z.cs+=r.s;}else{z.p+=r.f;z.ps+=r.s;}}
  const out=[];for(const k in A){const [al,rk]=k.split('|');if(!mine.has(rk))continue;const z=A[k],d=z.c-z.p;let typ='';
    if(!z.p&&z.c>=2)typ='신규 취항';else if(z.p&&(d>=(+cfg.n||3)||(d>=2&&(z.c/z.p-1)*100>=(+cfg.p||30))))typ='증편';if(typ)out.push({al,rk,typ,wc:z.c,wp:z.p,d,ds:z.cs-z.ps});}
  return out.sort((a,b)=>b.d-a.d);}
function msupWeekSum(scope){const W=msupWk();if(!W.ok)return W;const own=msupOwn(),R=msupRecs(),c=new Set(W.cur),p=new Set(W.pre),mine=new Set(),M={c:0,p:0},O={c:0,p:0},RT={},nk=new Set(),pk=new Set();
  for(const r of R){if(scope&&!scope(r.key))continue;if(r.al===own&&(c.has(r.d)||p.has(r.d)))mine.add(r.key);}
  for(const r of R){if(scope&&!scope(r.key))continue;const ic=c.has(r.d),ip=p.has(r.d);if(!ic&&!ip)continue;const z=ic?'c':'p';M[z]+=r.s;if(r.al===own)O[z]+=r.s;(ic?nk:pk).add(r.al+'|'+r.key);
    if(mine.has(r.key)){const x=RT[r.key]||(RT[r.key]={oc:0,op:0,cc:0,cp:0});if(r.al===own)x[ic?'oc':'op']+=r.s;else x[ic?'cc':'cp']+=r.s;}}
  // 주별 추이(받은 날짜를 끝에서부터 7일씩, 최대 8주)
  const ds=msupDays(),wk=[];for(let e=ds.length;e-7>=0&&wk.length<8;e-=7){const set=new Set(ds.slice(e-7,e));let m=0,o=0;for(const r of R){if(!set.has(r.d)||(scope&&!scope(r.key)))continue;m+=r.s;if(r.al===own)o+=r.s;}wk.unshift({k:ds[e-7],e:ds[e-1],m,o});}
  const rts=Object.keys(RT).map(k=>({k,...RT[k]})).sort((a,b)=>(b.cc-b.cp)-(a.cc-a.cp));
  return Object.assign(W,{own,M,O,rts,wk,al:msupAlerts(scope),newR:[...nk].filter(k=>!pk.has(k)).length,stopR:[...pk].filter(k=>!nk.has(k)).length});}
const msupPct=(a,b)=>b>0?(a/b-1)*100:NaN;
function msupAlertBox(){const W=msupWk(),cfg=msupAlCfg();
  if(!W.ok)return `<div class="card mkwide spal"><h3>경쟁사 증편 알림 <small>자사 노선</small></h3><p class="msg">자료 ${W.n}일째입니다. 최근 7일과 앞 7일을 비교하므로 <b>2주(14일)가 쌓이는 ${esc(W.start||'')}부터</b> 자동으로 알림이 표시됩니다. 홈 · 주간 보고서에도 같은 알림이 포함됩니다.</p></div>`;
  const A=msupAlerts();return `<div class="card mkwide spal"><h3>경쟁사 증편 알림 <small>자사(${esc(msupOwn())}) 노선 · 최근 7일(${W.cur[0].slice(5)}~${W.cur[6].slice(5)}) vs 앞 7일 · 기준</small><label class="fld fin"><span>주</span><input type="number" id="spAlN" min="1" value="${+cfg.n||3}">편 이상</label><label class="fld fin"><span>또는</span><input type="number" id="spAlP" min="5" step="5" value="${+cfg.p||30}">% 이상</label></h3>
  ${A.length?`<div class="tscroll"><table class="spt"><tr><th>항공사</th><th>노선</th><th>구분</th><th>앞 7일</th><th>최근 7일</th><th>차이(편)</th><th>공급석 차이</th></tr>${A.slice(0,15).map(x=>`<tr data-sprt="${esc(x.rk)}"><td class="l" title="${esc(msupAlN(x.al))}"><b class="mono">${esc(x.al)}</b> <span class="aln">${esc(msupAlN(x.al))}</span></td><td class="c mono">${esc(x.rk)}</td><td class="c"><span class="sptag ${x.typ==='신규 취항'?'t0':'t1'}">${x.typ}</span></td><td>${x.wp}</td><td>${x.wc}</td><td class="ngc">+${x.d}</td><td>${x.ds>0?'+':''}${mkFmt(x.ds)}</td></tr>`).join('')}</table></div>`:'<p class="msg">기준을 넘은 경쟁사 증편 · 신규 취항이 없습니다.</p>'}</div>`;}
/* 기번 · 좌석 배치표(인천 자료) */
function msupRegTbl(){const el=$('spRegB');if(!el)return;const W=msupWin(),cur=new Set(W.cur),R=msupRecs(),own=msupOwn(),M={},T={},q=(MSUP.rq||'').trim().toUpperCase();
  for(const r of R){if(!cur.has(r.d)||!r.rg)continue;for(const g in r.rg){const ty=(r.RG[g]||[])[1]||'',o=M[g]||(M[g]={g,al:r.al,ty,f:0,last:''});o.f+=r.rg[g];if(r.d>o.last)o.last=r.d;if(ty&&!o.ty)o.ty=ty;}}
  for(const g in M){const o=M[g],k=o.al+'|'+(o.ty||'?'),t=T[k]||(T[k]={al:o.al,ty:o.ty,n:0,f:0});t.n++;t.f+=o.f;}
  const regs=Object.values(M).filter(o=>!q||(o.g+' '+o.al+' '+o.ty+' '+msupAlN(o.al)).toUpperCase().includes(q)).sort((a,b)=>a.al===b.al?a.g.localeCompare(b.g):(a.al===own?-1:b.al===own?1:a.al.localeCompare(b.al)));
  const tys=Object.values(T).filter(o=>!q||(o.al+' '+o.ty+' '+msupAlN(o.al)).toUpperCase().includes(q)).sort((a,b)=>b.f-a.f);MSUP.regRows=regs;MSUP.tyRows=tys;
  const lim=MSUP.rlim||60;
  el.innerHTML=`<div class="fields"><label class="fld mkq"><input type="text" id="spRq" placeholder="항공사 코드 · 기번 · 기종 (예: KE, HL8324, 77W)" value="${esc(MSUP.rq||'')}"></label><button class="btn sm" id="spRegCsv">CSV 다운로드</button><span class="msg">${W.cur[0]} ~ ${W.cur[W.cur.length-1]} · 기번 ${regs.length.toLocaleString()}개 · 좌석 칸에 숫자를 입력하면 공급석 계산에 바로 반영되고 팀에 공유됩니다(비우면 기본값).</span></div>
  <h4 class="mkh4">항공사 × 기종 기본 좌석</h4><div class="tscroll"><table class="spt"><tr><th>항공사</th><th>기종</th><th>기번 수</th><th>운항(선택 기간)</th><th>대표 좌석</th><th>이 항공사 좌석(입력)</th></tr>${tys.slice(0,40).map(o=>{const ov=stRec('rsc','T:'+o.al+'|'+o.ty);return `<tr class="${o.al===own?'own':''}"><td class="l"><b class="mono">${esc(o.al)}</b> ${esc(msupAlN(o.al))}</td><td class="c mono">${esc(o.ty||'?')}</td><td>${o.n}</td><td>${o.f}</td><td>${MSUP_TS[o.ty]||'–'}</td><td><input type="number" min="1" class="spsi" data-rsk="T:${esc(o.al+'|'+o.ty)}" value="${ov&&ov.s?ov.s:''}" placeholder="${MSUP_TS[o.ty]||''}" ${o.ty?'':'disabled'}></td></tr>`;}).join('')}</table></div>
  <h4 class="mkh4">기번별</h4><div class="tscroll"><table class="spt"><tr><th>기번</th><th>항공사</th><th>기종</th><th>운항(선택 기간)</th><th>마지막 운항</th><th>계산에 사용하는 좌석</th><th>근거</th><th>이 기번 좌석(입력)</th></tr>${regs.slice(0,lim).map(o=>{const v=msupRegSeat(o.g,o.al,o.ty),ov=stRec('rsc','R:'+o.g);return `<tr class="${o.al===own?'own':''}"><td class="c mono"><b>${esc(o.g)}</b></td><td class="l"><span class="mono">${esc(o.al)}</span> ${esc(msupAlN(o.al))}</td><td class="c mono">${esc(o.ty||'?')}</td><td>${o.f}</td><td class="c mono">${o.last.slice(5)}</td><td><b>${v?v[0]:'–'}</b></td><td class="c"><small>${v?v[1]:'시장 자료/기본값'}</small></td><td><input type="number" min="1" class="spsi" data-rsk="R:${esc(o.g)}" value="${ov&&ov.s?ov.s:''}"></td></tr>`;}).join('')}</table></div>${regs.length>lim?`<button class="btn sm" id="spRegMore">더 보기 (${regs.length-lim}개 남음)</button>`:''}
  <p class="msg">기번은 인천공항 자료에만 표시됩니다(한국공항공사 공항은 기종 · 기번이 없어 시장 자료로 추정). 자사 기번은 「기준 정보 → 기재」의 좌석을 사용합니다. 좌석 배치는 항공사 · 기체마다 다르므로, 확인한 값을 입력하면 공급석 정확도가 올라갑니다.</p>`;
  $('spRq').oninput=e=>{MSUP.rq=e.target.value;MSUP.rlim=60;const p=e.target.selectionStart;msupRegTbl();const n=$('spRq');n.focus();try{n.setSelectionRange(p,p);}catch(_){}};
  const mo=$('spRegMore');if(mo)mo.onclick=()=>{MSUP.rlim=(MSUP.rlim||60)+200;msupRegTbl();};
  $('spRegCsv').onclick=()=>msupDl(`기번좌석표_${today()}.csv`,[['기번','항공사','항공사 이름','기종','운항(선택 기간)','마지막 운항','계산 좌석','근거','입력 좌석']].concat(MSUP.regRows.map(o=>{const v=msupRegSeat(o.g,o.al,o.ty),ov=stRec('rsc','R:'+o.g);return [o.g,o.al,msupAlN(o.al),o.ty,o.f,o.last,v?v[0]:'',v?v[1]:'',ov&&ov.s?ov.s:''];})));
  el.querySelectorAll('.spsi').forEach(i=>i.onchange=()=>{const k=i.dataset.rsk,v=Math.round(+i.value);if(i.value===''||!(v>0))stDel('rsc',k);else stPut('rsc',k,{s:v});MSUP.recAt=-1;MSUP.ls=null;MSUP.ver++;/* 3.30.5(S7-04): 실측 좌석 평균 · 공급 집계 · 찾기 카드가 같은 자료 버전을 봄 */noticeMsg('좌석을 저장했습니다. 공급석 계산에 반영됩니다.');MSUP.regOpen=1;supRender();});}
/* CSV 파일 받기(엑셀용 BOM) */
function msupDl(name,rows){const q=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;};const t='﻿'+rows.map(r=>r.map(q).join(',')).join('\r\n');
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv;charset=utf-8'}));a.download=dlNm(name);document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);noticeMsg(`${name} 파일을 받았습니다.`);}catch(e){noticeMsg('파일을 생성하지 못했습니다.',1);}}
function msupRawCsv(){const W=msupWin(),cur=new Set(W.cur),R=msupRecs().filter(r=>cur.has(r.d)&&msupPass(r));
  msupDl(`공급동향_원자료_${W.cur[0]}_${W.cur[W.cur.length-1]}.csv`,[['날짜','항공사','항공사 이름','구분','한국 공항','상대 공항','노선','자료 쪽','지역','운항','결항','공급석(추정)','좌석 근거','기종(편수)']].concat(R.map(r=>[r.d,r.al,msupAlN(r.al),MKGN[r.g]||'',r.ap,r.oth,r.key,r.io==='D'?'출발':'도착',r.reg,r.f,r.c,Math.round(r.s),r.e,Object.keys(r.t).map(t=>t+' '+r.t[t]).join(' / ')])));}
/* ── 항공포털 「일자별 통계 → 노선」 → 노선 · 항공사별 탑승률 = 탑승객 ÷ 실측 공급석 ──
   항공포털은 최근 7일을 뺀 날짜의 한국 공항 × 상대 공항 × 항공사별 운항 · 여객(유임+환승, 잠정치)을 줌(날짜 1일씩도 조회 가능).
   「항공포털 일괄 다운로드」(즐겨찾기 단추)를 항공포털 화면에서 누르면 15개 공항 × 국제 · 국내 × 날짜별로 받아 CSV 하나로 다운로드 → 여기서 가져오기.
   저장 줄: [시작일, 끝 날, 노선 키, 항공사(ICAO, 없으면 ''), 탑승객, 운항] */
const DPX={list:null,sel:0,raw:null,prev:null,open:null};
const DPX_AP=['RKSI','RKSS','RKTU','RKNY','RKJK','RKNW','RKPK','RKPC','RKTN','RKJJ','RKJY','RKPU','RKTH','RKPS','RKJB'];
async function dpxLoad(){if(DPX.list)return DPX.list;try{const s=await Store.get('dailyPax');DPX.list=s&&Array.isArray(s.list)?s.list:[];}catch(e){DPX.list=[];}return DPX.list;}
async function dpxSave(){try{await Store.set('dailyPax',{list:DPX.list});}catch(e){noticeMsg('이 브라우저에 저장하지 못했습니다.',1);}}
const dpxDate=v=>{if(v==null||v==='')return '';if(typeof v==='number'||/^\d{5}(\.\d+)?$/.test(String(v))){const n=+v;if(n>30000&&n<80000){const d=new Date(Date.UTC(1899,11,30)+n*864e5);return d.toISOString().slice(0,10);}}
  const m=/(\d{4})\D{0,2}(\d{1,2})\D{0,2}(\d{1,2})/.exec(String(v));return m?`${m[1]}-${pad(+m[2])}-${pad(+m[3])}`:'';};
let DPX_I2A=null;function dpxIcao(c){if(!DPX_I2A){DPX_I2A={};(GEO.apt||'').split('\n').forEach(l=>{const f=l.split('\t');if(f[1]&&f[0]&&!DPX_I2A[f[1]])DPX_I2A[f[1]]=f[0];});}return DPX_I2A[c]||'';}
let DPX_AL=null;const dpxAl2=icao=>{if(!DPX_AL){DPX_AL={};for(const k in MKIATA)DPX_AL[MKIATA[k]]=k;}return DPX_AL[icao]||'';};
function dpxRange(){const t=dnum(today()),e=t-8,dw=isoDow(e),end=e-(dw%7===0?0:dw),st=end-6;return [dstr(st),dstr(end)];}   // 조회 가능한 마지막 월~일
/* 항공포털 화면에서 실행하는 받기 코드(즐겨찾기 단추 · 콘솔 붙여넣기 공용) */
function dpxGrabCode(){return `(async()=>{if(!/airportal\\.go\\.kr$/.test(location.hostname)){alert('항공포털(airportal.go.kr) 화면을 연 상태에서 눌러 주세요.');return;}
const z=n=>String(n).padStart(2,'0'),f=d=>d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate());const t=new Date();t.setDate(t.getDate()-8);while(t.getDay()!==0)t.setDate(t.getDate()-1);const s=new Date(t);s.setDate(s.getDate()-6);
const a=prompt('받을 기간(최근 7일은 조회 불가)\\n예: 2026-11-16~2026-11-22',f(s)+'~'+f(t));if(!a)return;const m=a.match(/(\\d{4}-\\d{2}-\\d{2})\\s*~\\s*(\\d{4}-\\d{2}-\\d{2})/);if(!m){alert('기간 형식: 2026-11-16~2026-11-22');return;}
const ds=[];for(let d=new Date(m[1]+'T00:00');d<=new Date(m[2]+'T00:00');d.setDate(d.getDate()+1))ds.push(f(d));if(ds.length>31){alert('1회 31일까지 받을 수 있습니다.');return;}
const ap=${JSON.stringify(DPX_AP)},out=[['날짜','한국공항','상대공항','항공사','운항출발','운항도착','여객출발','여객도착']],T0=document.title;let n=0,bad=0;
for(const d of ds)for(const k of ap)for(const ty of ['I','D']){n++;document.title='받는 중 '+n+'/'+(ds.length*ap.length*2);try{const r=await fetch('/stats/transport/selectDailyStatisticsByRoute.do',{method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8'},body:JSON.stringify({startDt:d.replace(/-/g,''),endDt:d.replace(/-/g,''),koreaAirport:k,airlineType:ty})});const j=await r.json();(j.content||[]).forEach(x=>out.push([d,k,x.ap_ROUTE,x.al_ICAO,x.dep_FP,x.arr_FP,x.dep_PERSON,x.arr_PERSON]));}catch(e){bad++;}await new Promise(r=>setTimeout(r,150));}
document.title=T0;const b=new Blob(['\\ufeff'+out.map(r=>r.join(',')).join('\\r\\n')],{type:'text/csv'}),l=document.createElement('a');l.href=URL.createObjectURL(b);l.download='airportal_daily_'+ds[0]+'_'+ds[ds.length-1]+'.csv';document.body.appendChild(l);l.click();
alert('완료: '+(out.length-1)+'줄'+(bad?' (실패 '+bad+'건)':'')+'\\n다운로드한 파일을 Liberaura 「공급 동향 → 항공포털 실적 가져오기」에 업로드하세요.');})();`;}
/* 받기 코드로 만든 CSV(날짜 · 한국공항 · 상대공항 · 항공사 · 운항출발/도착 · 여객출발/도착) */
function dpxParseGrab(rows){const H=rows[0].map(x=>String(x||'').trim()),ix=n=>H.indexOf(n),cD=ix('날짜'),cK=ix('한국공항'),cO=ix('상대공항'),cA=ix('항공사'),fd=ix('운항출발'),fa=ix('운항도착'),pd=ix('여객출발'),pa=ix('여객도착');
  const nv=v=>{const x=parseFloat(String(v==null?'':v).replace(/,/g,''));return isFinite(x)?x:0;},agg={},unAp={};let n=0,skip=0;
  for(let i=1;i<rows.length;i++){const r=rows[i];const d=dpxDate(r[cD]);let k=dpxIcao(String(r[cK]||'').trim()),o=dpxIcao(String(r[cO]||'').trim());if(!o&&/^[A-Z]{3}$/.test(String(r[cO]||'')))o=String(r[cO]);
    if(!d||!k||!o){if(r[cO])unAp[r[cO]]=1;skip++;continue;}const al=String(r[cA]||'').trim().toUpperCase(),dom=msupKR(o);
    // 국내선: 각 공항의 출발만(두 공항을 다 받으면 양방향), 국제선: 출발+도착
    const key=dom?(k<o?k+'-'+o:o+'-'+k):k+'-'+o,p=dom?nv(r[pd]):nv(r[pd])+nv(r[pa]),f=dom?nv(r[fd]):nv(r[fd])+nv(r[fa]),kk=d+'|'+key+'|'+al,z=agg[kk]||(agg[kk]=[d,d,key,al,0,0]);z[4]+=p;z[5]+=f;n++;}
  const out=Object.values(agg).filter(r=>r[4]>0||r[5]>0),ds=[...new Set(out.map(r=>r[0]))].sort();return {rows:out,n,skip,unAp,from:ds[0]||'',to:ds[ds.length-1]||'',daily:true,al:true};}
/* 항공포털에서 직접 받은 엑셀(일자별 통계 공항노선 · 노선 탭) — 날짜 열이 없으면 조회 기간을 넣음 */
function dpxParse(rows,from,to){if(rows[0]&&rows[0].map(x=>String(x||'').trim()).includes('한국공항'))return dpxParseGrab(rows);
  const apN=mkpApMap(),nv=v=>{const x=parseFloat(String(v==null?'':v).replace(/,/g,''));return isFinite(x)?x:0;},unAp={};
  const apOf=v=>{v=String(v||'').trim();if(!v)return '';const u=v.toUpperCase();if(/^[A-Z]{3}$/.test(u))return u;const m4=/\(([A-Z]{4})\)/.exec(u);if(m4&&dpxIcao(m4[1]))return dpxIcao(m4[1]);if(/^[A-Z]{4}$/.test(u)&&dpxIcao(u))return dpxIcao(u);const m=/\(([A-Z]{3})\)/.exec(u);if(m)return m[1];const k=apN[mkpN(v)]||apN[mkpN(v.replace(/\(.*?\)/g,''))]||apN[mkpN(v.replace(/(국제)?공항$/,''))];if(k)return k;unAp[v]=(unAp[v]||0)+1;return '';};
  let h1=-1;for(let i=0;i<Math.min(20,rows.length);i++){const t=rows[i].map(c=>String(c||'')).join('|');if(/공항|노선/.test(t)&&/여객|운항|계획/.test(t)){h1=i;break;}}
  if(h1<0)throw new Error('제목 줄(공항 · 노선 · 여객)을 찾지 못했습니다.');
  const fill=r=>{const o=[];let last='';for(let j=0;j<r.length;j++){const v=String(r[j]==null?'':r[j]).trim();if(v)last=v;o.push(v||last);}return o;};
  const H1=fill(rows[h1]);let st=h1+1,H2=[];const r2=rows[h1+1]||[];if(r2.some(c=>/출발|도착|합계|소계|^계$/.test(String(c||'')))&&!r2.some(c=>dpxDate(c))){H2=rows[h1+1].map(c=>String(c||'').trim());st=h1+2;}
  const N=H1.map((x,j)=>(x+' '+(H2[j]||'')).replace(/\s+/g,' ').trim()),fi=re=>N.findIndex(n=>re.test(n));
  const cD=fi(/날짜|일자|일시|DATE/i),cAl=fi(/항공사/),cR=fi(/노선|상대\s*공항|도착지/),cR2=cR>=0&&/노선/.test(N[cR])&&N[cR+1]===N[cR]?cR+1:-1,cA=N.findIndex(n=>/공항/.test(n)&&!/상대|도착지|노선/.test(n));
  const pdc=N.map((n,j)=>/여객|승객/.test(n)&&/출발/.test(n)?j:-1).filter(j=>j>=0),pac=N.map((n,j)=>/여객|승객/.test(n)&&/도착/.test(n)?j:-1).filter(j=>j>=0),ptc=N.map((n,j)=>/여객|승객/.test(n)&&/소계|합계|계$/.test(n)?j:-1).filter(j=>j>=0);
  const fdc=N.map((n,j)=>/운항/.test(n)&&/출발/.test(n)&&!/계획|결항/.test(n)?j:-1).filter(j=>j>=0),fac=N.map((n,j)=>/운항/.test(n)&&/도착/.test(n)&&!/계획|결항/.test(n)?j:-1).filter(j=>j>=0);
  if(!pdc.length&&!ptc.length)throw new Error('여객 열을 찾지 못했습니다. 항공포털 「일자별 통계 → 노선(또는 공항노선)」의 엑셀인지 확인하세요.');
  if(cR<0)throw new Error('노선(상대 공항) 열을 찾지 못했습니다.');
  if(cD<0&&(!from||!to))throw new Error('파일에 날짜 열이 없습니다. 위 「기간」에 조회한 시작일 · 끝 날을 입력해 주세요.');
  const S=(r,c)=>c.reduce((s,j)=>s+nv(r[j]),0),agg={};let n=0,skip=0;
  for(let i=st;i<rows.length;i++){const r=rows[i];if(!r||!r.length)continue;const t=String(r[cR]||'').trim();if(!t||/합계|소계|^계$|총계|국내선|국제선/.test(t)){continue;}
    let a,b;if(cR2>=0){a=apOf(r[cR]);b=apOf(r[cR2]);}else{a=cA>=0?apOf(r[cA]):'';const parts=t.split(/\s*(?:-|–|→|↔|~|\/|>)\s*/).filter(Boolean);if(parts.length>=2){const x=apOf(parts[0]),y=apOf(parts[parts.length-1]);if(a&&x===a)b=y;else if(a&&y===a)b=x;else{if(!a)a=x;b=y;}}else b=apOf(t);}
    if(!a||!b||a===b){skip++;continue;}if(!msupKR(a)&&msupKR(b))[a,b]=[b,a];if(!msupKR(a)){skip++;continue;}const dom=msupKR(b),key=dom?(a<b?a+'-'+b:b+'-'+a):a+'-'+b;
    const d=cD>=0?dpxDate(r[cD]):'',f0=cD>=0?d:from,t0=cD>=0?d:to;if(!f0){skip++;continue;}const al=cAl>=0?String(r[cAl]||'').trim().toUpperCase():'';
    const p=dom&&pdc.length?S(r,pdc):(pdc.length||pac.length?S(r,pdc)+S(r,pac):S(r,ptc)),f=dom&&fdc.length?S(r,fdc):S(r,fdc)+S(r,fac),kk=f0+'|'+t0+'|'+key+'|'+al,z=agg[kk]||(agg[kk]=[f0,t0,key,al,0,0]);z[4]+=p;z[5]+=f;n++;}
  const out=Object.values(agg).filter(r=>r[4]>0),ds=[...new Set(out.flatMap(r=>[r[0],r[1]]))].sort();return {rows:out,n,skip,unAp,from:ds[0]||from,to:ds[ds.length-1]||to,daily:cD>=0,al:cAl>=0};}
/* 탑승률: 같은 날짜의 실측 공급석(항공사 × 노선, 국내선 한 번) — 날짜별 자료는 실측이 있는 날끼리만 맞춤 */
function dpxCalc(imp){const own=msupIc(msupOwn()),R=msupRecs(),idx={};for(const r of R){(idx[r.key+'|'+r.d]=idx[r.key+'|'+r.d]||[]).push(r);}
  const days=(f,t)=>{const a=[];for(let d=dnum(f);d<=dnum(t);d++)a.push(dstr(d));return a;};
  const RT={};
  for(const x of imp.rows){const al=x.length>5?x[3]:'',pax=x.length>5?x[4]:x[3],key=x[2],dd=days(x[0],x[1]);let s=0,sa={},have=0;
    for(const d of dd){const L=idx[key+'|'+d];if(!L)continue;have++;for(const r of L){s+=r.s;const ic=msupIc(r.al);sa[ic]=(sa[ic]||0)+r.s;}}
    const z=RT[key]||(RT[key]={key,p:0,s:0,cov:0,tot:0,al:{},ms:{},pa:{}});z.p+=have?pax:0;z.pAll=(z.pAll||0)+pax;
    if(!z._seen)z._seen=new Set();for(const d of dd){if(z._seen.has(d))continue;z._seen.add(d);z.tot++;const L=idx[key+'|'+d];if(!L)continue;z.cov++;for(const r of L){z.s+=r.s;const ic=msupIc(r.al);z.ms[ic]=(z.ms[ic]||0)+r.s;}}
    if(al&&have)z.pa[al]=(z.pa[al]||0)+pax;}
  const rows=Object.values(RT).map(z=>{const als=Object.keys(Object.assign({},z.ms,z.pa)).map(a=>({al:a,p:z.pa[a]||0,s:z.ms[a]||0,lf:z.ms[a]>0&&z.pa[a]!=null?z.pa[a]/z.ms[a]*100:NaN})).sort((a,b)=>b.p-a.p||b.s-a.s);
    const o=als.find(a=>a.al===own),oth=als.filter(a=>a.al!==own),cp=oth.reduce((t,a)=>t+a.p,0),cs=oth.reduce((t,a)=>t+(z.pa[a.al]!=null?a.s:0),0);
    const hasAl=Object.keys(z.pa).length>0,sl=hasAl?Object.keys(z.pa).reduce((t,a)=>t+(z.ms[a]||0),0):z.s;   // 항공사별 자료면 여객이 있는 항공사의 공급석끼리
    return {key:z.key,pax:z.pAll||0,pm:z.p,s:z.s,sl,lf:sl>0&&z.p>0?z.p/sl*100:NaN,own:!!(o&&(o.s>0||o.p>0)),olf:o?o.lf:NaN,clf:cs>0?cp/cs*100:NaN,als,nal:als.filter(a=>a.s>0||a.p>0).length,cov:Math.min(z.cov,z.tot),tot:z.tot,hasAl:Object.keys(z.pa).length>0};});
  return rows.sort((a,b)=>b.pax-a.pax);}
const dpxAlN=ic=>{const a=MKAL[ic];if(a)return a[0];const c=dpxAl2(ic);return c?msupAlN(c)||ic:ic;};
function dpxCard(){const L=DPX.list||[],[r0,r1]=dpxRange();
  const how=`항공포털(airportal.go.kr) 화면에서 「항공포털 일괄 다운로드」 단추(즐겨찾기)를 누르면 15개 공항 × 국제 · 국내 × 날짜별 <b>노선 · 항공사별 여객</b>을 CSV 하나로 받습니다(지난주면 1분 안팎) → 「가져오기」. 최근 7일은 항공포털에서 조회되지 않으므로 매주 월요일에 지난주(${r0.slice(5)}~${r1.slice(5)}처럼)를 받습니다.`;
  if(!L.length)return `<div class="card mkwide spdpx"><h3>노선 · 항공사별 탑승률 — 항공포털 실적 ÷ 실측 공급석</h3><p class="msg">${how}</p><p class="msg">항공포털 「항공통계 → 일자별 통계 → 노선」은 한국 공항 × 상대 공항 × <b>항공사</b>별 운항 · 여객(유임+환승, 잠정치)을 날짜별로 줍니다. 이 여객을 같은 날짜의 실측 공급석(실제 운항 편 · 기종 · 기번)으로 나누면 <b>자사 · 경쟁사 각각의 탑승률</b>이 매주 자동으로 계산됩니다.</p><div class="fields"><button class="btn pri sm" id="dpxOpen">항공포털 실적 가져오기 · 받기 단추</button></div></div>`;
  const imp=L[Math.min(DPX.sel,L.length-1)],R=dpxCalc(imp),T=R.reduce((t,r)=>{t.p+=r.pm;t.s+=r.sl;return t;},{p:0,s:0}),mine=R.filter(r=>r.own),cov=R.length?Math.round(R.reduce((t,r)=>t+r.cov,0)/Math.max(1,R.reduce((t,r)=>t+r.tot,0))*100):0;DPX.rows=R;
  const f=v=>isFinite(v)?v.toFixed(1)+'%':'–',q=(DPX.q||'').toUpperCase(),V=R.filter(r=>(!DPX.mine||r.own)&&(!q||(r.key+' '+r.als.map(a=>a.al).join(' ')).toUpperCase().includes(q)));
  return `<div class="card mkwide spdpx"><h3>노선 · 항공사별 탑승률 — 항공포털 실적 ÷ 실측 공급석 <small>${esc(imp.from)} ~ ${esc(imp.to)} · 노선 ${R.length}개 · 실측 공급석이 있는 날 ${cov}%</small><span class="mkfill"></span><select id="dpxSel">${L.map((x,i)=>`<option value="${i}"${i===Math.min(DPX.sel,L.length-1)?' selected':''}>${esc(x.from)} ~ ${esc(x.to)}</option>`).join('')}</select><button class="btn sm" id="dpxOpen">가져오기 · 목록</button><button class="btn sm" id="dpxCsv">CSV 다운로드</button></h3>
  <div class="kpis mkk">${[['탑승객(실측 날짜)',mkFmt(T.p)],['공급석(실측)',mkFmt(T.s)],['전체 탑승률',f(T.s?T.p/T.s*100:NaN)],['자사 노선',mine.length+'개']].map(x=>`<div class="kpi"><span>${x[0]}</span><b>${x[1]}</b><small></small></div>`).join('')}</div>
  <div class="fields"><label class="chk"><input type="checkbox" id="dpxMine"${DPX.mine?' checked':''}> 자사 노선만</label><label class="fld mkq"><input type="text" id="dpxQ" placeholder="노선 · 항공사(예: NRT, KAL)" value="${esc(DPX.q||'')}"></label></div>
  ${cov<50?`<p class="mkest"><b>실측 공급석 부족</b> 이 기간은 공급 동향 자료(항공포털 실적 · 실시간 수집)가 있는 날이 ${cov}%입니다. 탑승률은 실측이 있는 날끼리만 계산합니다.</p>`:''}
  <div class="tscroll"><table class="spt"><tr><th>노선</th><th>도착 도시</th><th>탑승객</th><th>공급석(실측)</th><th>노선 탑승률</th><th>자사 탑승률</th><th>경쟁사 합계</th><th>항공사별 탑승률 (탑승객 많은 순)</th><th>실측 일수</th></tr>${V.slice(0,80).map(r=>{const [a,b]=r.key.split('-');return `<tr class="${r.own?'own':''}" data-dpxk="${esc(r.key)}"><td class="c mono">${esc(r.key)}${r.own?' <span class="mkown">자사</span>':''}</td><td class="l">${esc(msupApN(b))}</td><td>${mkFmt(r.pax)}</td><td>${r.s?mkFmt(r.s):'–'}</td><td><b>${f(r.lf)}</b></td><td>${f(r.olf)}</td><td class="${isFinite(r.clf)&&isFinite(r.olf)&&r.clf-r.olf>=5?'ngc':''}">${f(r.clf)}</td><td class="l"><small>${r.hasAl?r.als.filter(x=>x.p>0||x.s>0).slice(0,6).map(x=>`<span class="${x.al===msupIc(msupOwn())?'dpxo':''}" title="${esc(dpxAlN(x.al))} · 탑승객 ${mkFmt(x.p)} · 공급석 ${mkFmt(x.s)}">${esc(x.al)} ${f(x.lf)}</span>`).join(' · '):'항공사 구분 없는 자료'}</small></td><td>${r.cov}/${r.tot}</td></tr>`;}).join('')}</table></div>
  <p class="msg">탑승객 = 항공포털 잠정치(유임+환승, 국제선 출발+도착 · 국내선 두 공항 출발 합 = 양방향). 공급석 = 같은 날짜 실측(인천 = 기번 · 기종 좌석, 다른 공항 = 시장 자료 편당 공급석). 탑승률은 실측이 있는 날끼리만 계산하며 공급석 추정 오차만큼 달라질 수 있습니다. 항공사 코드는 ICAO(TWB = 자사, KAL 대한항공, JJA 제주항공 …).</p></div>`;}
function dpxWire(){const o=$('dpxOpen');if(o)o.onclick=dpxDlg;const s=$('dpxSel');if(s)s.onchange=()=>{DPX.sel=+s.value;supRender();};
  const mi=$('dpxMine');if(mi)mi.onchange=()=>{DPX.mine=mi.checked;supRender();};const qq=$('dpxQ');if(qq)qq.onchange=()=>{DPX.q=qq.value;supRender();};
  const c=$('dpxCsv');if(c)c.onclick=()=>{const L=DPX.list[Math.min(DPX.sel,DPX.list.length-1)],rows=[['노선','항공사','항공사 이름','탑승객','공급석(실측)','탑승률(%)','기간']];(DPX.rows||[]).forEach(r=>{rows.push([r.key,'(노선 합계)','',r.pm,Math.round(r.s),isFinite(r.lf)?r.lf.toFixed(1):'',L.from+'~'+L.to]);r.als.forEach(a=>rows.push([r.key,a.al,dpxAlN(a.al),a.p,Math.round(a.s),isFinite(a.lf)?a.lf.toFixed(1):'',L.from+'~'+L.to]));});msupDl(`노선항공사탑승률_${L.from}_${L.to}.csv`,rows);};}
function dpxDlg(){let g=$('dpxDlg');if(!g){g=document.createElement('div');g.className='gdlg';g.id='dpxDlg';g.hidden=true;g.innerHTML='<div class="gbox mkpbox" role="dialog" aria-label="항공포털 실적 가져오기"></div>';document.body.appendChild(g);g.addEventListener('click',e=>{if(e.target===g)g.hidden=true;});}
  DPX.raw=null;DPX.prev=null;g.hidden=false;dpxDraw();}
function dpxDraw(){const box=document.querySelector('#dpxDlg .gbox');if(!box)return;const L=DPX.list||[],[r0,r1]=dpxRange(),P=DPX.prev,code=dpxGrabCode();
  box.innerHTML=`<div class="ghead"><b>항공포털 실적 가져오기</b><button class="btn sm" id="dpxX">닫기</button></div>
  <h4 class="mkh4">① 처음 한 번 — 「항공포털 일괄 다운로드」 단추 만들기</h4>
  <p class="msg">아래 단추를 브라우저 <b>즐겨찾기(북마크) 줄로 끌어다 놓습니다</b>. 끌어 놓기가 안 되면 「코드 복사」 후 항공포털 화면에서 F12 → Console에 붙여넣고 Enter.</p>
  <div class="fields"><a class="btn pri sm dpxbm" id="dpxBm" href="#">✈ 항공포털 일괄 다운로드</a><button class="btn sm" id="dpxCopy">코드 복사</button><a class="btn sm" href="https://www.airportal.go.kr/stats/transport/dailyRoute.do" target="_blank" rel="noopener">항공포털 일자별 통계(노선) 열기 ↗</a></div>
  <h4 class="mkh4">② 매주 — 항공포털 화면에서 단추를 누르고 파일 불러오기</h4>
  <p class="msg">항공포털(어느 화면이든)에서 단추를 누르면 기간을 묻습니다(기본 = 조회 가능한 지난주 ${r0} ~ ${r1}). 15개 공항 × 국제 · 국내 × 날짜별로 받아 <b>airportal_daily_…csv</b> 한 파일로 다운로드합니다. 그 파일을 아래에 업로드합니다. 항공포털에서 직접 다운로드한 「일자별 통계」 엑셀도 업로드할 수 있습니다(날짜 열이 없으면 기간 입력).</p>
  <div class="fields"><label class="fld"><span>기간 시작(엑셀용)</span><input type="date" id="dpxF" value="${r0}"></label><label class="fld"><span>끝 날</span><input type="date" id="dpxT" value="${r1}"></label><label class="fld"><span>파일(csv · xlsx)</span><input type="file" id="dpxFile" accept=".csv,.xlsx,.txt"></label><button class="btn sm" id="dpxRead">읽기</button></div>
  <div class="fields"><label class="fld fgrow"><span>또는 표를 복사해 붙여넣기</span><textarea id="dpxTxt" rows="2"></textarea></label></div>
  <p class="msg" id="dpxMsg">${P?`읽은 줄 ${P.n.toLocaleString()} · 노선 × 항공사 × 날짜 ${P.rows.length.toLocaleString()}개 · 기간 ${P.from} ~ ${P.to}${P.al?' · 항공사별':' · 항공사 구분 없음'}${P.skip?` · 제외한 줄 ${P.skip}`:''}${Object.keys(P.unAp).length?` · 인식하지 못한 공항: ${esc(Object.keys(P.unAp).slice(0,8).join(', '))}`:''}`:''}</p>
  ${P?`<div class="fields"><button class="btn pri sm" id="dpxSave">이 자료 저장</button><span class="msg">같은 기간의 자료는 새 자료로 대체합니다. 이 브라우저(PC)에 저장됩니다.</span></div>`:''}
  <h4 class="mkh4">저장된 자료</h4>${L.length?`<div class="tscroll"><table class="spt"><tr><th>기간</th><th>행</th><th>탑승객</th><th>항공사별</th><th>가져온 날</th><th></th></tr>${L.map((x,i)=>`<tr><td class="c mono">${esc(x.from)} ~ ${esc(x.to)}</td><td>${x.rows.length.toLocaleString()}</td><td>${mkFmt(x.rows.reduce((s,r)=>s+(r.length>5?r[4]:r[3]),0))}</td><td class="c">${x.rows.some(r=>r.length>5&&r[3])?tL('예','Yes'):tL('아니요','No')}</td><td class="c mono">${hTime(x.at).slice(0,10)}</td><td class="c"><button class="btn sm danger" data-dpxdel="${i}">삭제</button></td></tr>`).join('')}</table></div>`:'<p class="msg">아직 없습니다.</p>'}`;
  const bm=$('dpxBm');bm.setAttribute('href','javascript:'+encodeURIComponent(code));bm.onclick=e=>{e.preventDefault();noticeMsg('이 단추는 즐겨찾기 줄로 끌어다 놓은 후, 항공포털 화면에서 누릅니다.');};
  $('dpxCopy').onclick=()=>navigator.clipboard.writeText(code).then(()=>noticeMsg('받기 코드를 복사했습니다. 항공포털 화면에서 F12 → Console에 붙여넣고 Enter.'),()=>noticeMsg('복사하지 못했습니다.',1));
  $('dpxX').onclick=()=>{$('dpxDlg').hidden=true;};
  $('dpxFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const buf=await f.arrayBuffer();DPX.raw=/\.xlsx$/i.test(f.name)?await mkpXlsx(buf):mkpCsv(mkpDecode(buf));$('dpxMsg').textContent=`${f.name} · ${DPX.raw.length.toLocaleString()}행 — 「읽기」를 누르세요.`;}catch(err){$('dpxMsg').textContent=String(err.message||err);}};
  $('dpxRead').onclick=()=>{try{if($('dpxTxt').value.trim())DPX.raw=mkpCsv($('dpxTxt').value);if(!DPX.raw)throw new Error('파일을 선택하거나 표를 붙여넣어 주세요.');DPX.prev=dpxParse(DPX.raw,$('dpxF').value,$('dpxT').value);dpxDraw();}catch(err){$('dpxMsg').textContent=String(err.message||err);}};
  const sv=$('dpxSave');if(sv)sv.onclick=async()=>{const P=DPX.prev;DPX.list=(DPX.list||[]).filter(x=>!(x.from===P.from&&x.to===P.to));DPX.list.push({from:P.from,to:P.to,rows:P.rows,at:Date.now(),al:P.al});DPX.list.sort((a,b)=>a.to<b.to?1:-1);DPX.sel=0;await dpxSave();DPX.prev=null;DPX.raw=null;dpxDraw();supRender();noticeMsg(`${P.from} ~ ${P.to} 자료를 저장했습니다.`);};
  box.querySelectorAll('[data-dpxdel]').forEach(b=>b.onclick=async()=>{DPX.list.splice(+b.dataset.dpxdel,1);await dpxSave();dpxDraw();supRender();});}

/* ── 자료 대조(항공포털 ↔ 실시간 수집) · 자료 확인 알림 ── */
const msupYm=()=>today().slice(0,7);
function msupDataAlerts(){const I=MSUP.A.idx,out=[];if(!I||!I.to)return out;const lag=dnum(today())-dnum(I.to);
  if(lag>4)out.push({sv:1,k:'stale',t:`항공포털 실적이 ${esc(I.to)}에서 멈춤(${lag-1}일 늦음) — 자동 갱신(GitHub 「항공포털 실적 이어 붙이기」)이 실행되지 않았습니다. GitHub Actions에서 「Run workflow」로 직접 실행하거나 관리자에게 알려 주세요. 그동안은 실시간 수집 자료로 채웁니다.`});
  if((DB.ui||{}).spChk!==msupYm())out.push({sv:0,k:'month',t:`이번 달(${msupYm()}) 공급 자료 대조 확인 — 항공포털 실적과 실시간 수집의 공항별 운항 편수를 비교해 큰 차이가 없는지 봅니다(한 달에 한 번).`});
  return out;}
function msupCmpCard(){const I=MSUP.A.idx,L=(MSUP.idx&&MSUP.idx.days)||[];if(!I)return '';
  const ov=L.filter(d=>d>=I.from&&d<=I.to&&MSUP.A.d[d]&&MSUP.c[d]&&MSUP.c[d].o);if(!ov.length)return '';
  const live0=msupLive0(),cnt=(src,ap,io)=>{const x=src[ap+'|'+io]||{};let n=0;for(const k in x)n+=x[k][0]||0;return n;},aps=(I.airports||[]).slice(),A={},Dd=[];
  for(const d of ov){const a=MSUP.A.d[d].src||{},b=MSUP.c[d].o.src||{};let ta=0,tb=0;for(const ap of aps){if(!b[ap+'|D']&&!b[ap+'|A'])continue;const z=A[ap]||(A[ap]={ad:0,bd:0,aa:0,ba:0});if(d===live0)continue;const v=[cnt(a,ap,'D'),cnt(b,ap,'D'),cnt(a,ap,'A'),cnt(b,ap,'A')];z.ad+=v[0];z.bd+=v[1];z.aa+=v[2];z.ba+=v[3];ta+=v[0]+v[2];tb+=v[1]+v[3];}
    if(d===live0){for(const ap of aps){if(!b[ap+'|D']&&!b[ap+'|A'])continue;ta+=cnt(a,ap,'D')+cnt(a,ap,'A');tb+=cnt(b,ap,'D')+cnt(b,ap,'A');}}Dd.push([d,ta,tb]);}
  const pc=(a,b)=>a?((b-a)/a*100):NaN,cl=v=>!isFinite(v)?'':Math.abs(v)<=5?'pos':Math.abs(v)<=15?'':'neg',td=(a,b)=>{const v=pc(a,b);return `<td class="r">${mkFmt(a)}</td><td class="r">${mkFmt(b)}</td><td class="r ${cl(v)}">${isFinite(v)?(v>0?'+':'')+v.toFixed(1)+'%':'–'}</td>`;};
  const done=(DB.ui||{}).spChk===msupYm(),open=MSUP.cmpOpen||!done;
  return `<details class="card mkwide" id="spCmpBox"${open?' open':''}><summary><b>자료 대조 — 항공포털 실적 ↔ 실시간 수집</b> <small class="msg">${tL(`겹치는 날 ${ov.length}일(${ov[0]} ~ ${ov[ov.length-1]}) · 운항 편수(결항 제외)`,`${ov.length} overlapping days (${ov[0]} ~ ${ov[ov.length-1]}) · flights (excluding cancellations)`)} · ${done?'이번 달 확인함':'<b class="neg">이번 달 확인 전</b>'}</small></summary>
    <p class="msg">항공포털은 국토교통부 집계 실적(전날까지, 공동운항 중복 없음), 실시간 수집은 공항 운항 정보(15분마다, 결항 · 기종 · 기번 있음)입니다. 차이 ±5% 이내 = 초록, 15% 넘음 = 빨강. 한국공항공사 공항(김포 · 김해 · 제주 등)은 2026-11-30 수집분부터 공동운항을 한 편으로 묶었으므로, 그 전날(2026-11-29)은 공동운항이 겹쳐 있는 이 공항들의 실시간 자료를 쓰지 않고 인천만 비교합니다. 수집 첫날(${esc(live0)})은 하루가 다 차지 않아 공항별 표에서 제외합니다.</p>
    ${aps.some(ap=>A[ap]&&(A[ap].ad+A[ap].bd+A[ap].aa+A[ap].ba))?'':'<p class="msg">공항별 표는 수집 첫날 다음 날의 항공포털 실적이 들어오면(다음 날 오전 자동 갱신) 표시됩니다.</p>'}
    <div class="tscroll"${aps.some(ap=>A[ap]&&(A[ap].ad+A[ap].bd+A[ap].aa+A[ap].ba))?'':' hidden'}><table class="spt"><tr><th rowspan="2">공항</th><th colspan="3">출발</th><th colspan="3">도착</th></tr><tr><th>항공포털</th><th>실시간</th><th>차이</th><th>항공포털</th><th>실시간</th><th>차이</th></tr>
    ${aps.filter(ap=>A[ap]&&(A[ap].ad+A[ap].bd+A[ap].aa+A[ap].ba)).map(ap=>`<tr><td class="l"><b class="mono">${ap}</b> ${esc(msupApN(ap))}</td>${td(A[ap].ad,A[ap].bd)}${td(A[ap].aa,A[ap].ba)}</tr>`).join('')}</table></div>
    <div class="tscroll"><table class="spt"><tr><th>날짜</th><th>항공포털</th><th>실시간</th><th>차이</th></tr>${Dd.map(x=>`<tr><td class="c mono">${x[0]}${x[0]===live0?' <small>(수집 첫날)</small>':''}</td>${td(x[1],x[2])}</tr>`).join('')}</table></div>
    <p>${done?`<span class="msg">${msupYm()} 대조 확인을 마쳤습니다. 다음 달 1일에 다시 알림이 표시됩니다.</span>`:`<button class="btn pri sm" id="spChkOk">이번 달 대조 확인 완료</button> <span class="msg">누르면 홈 · 이 화면의 월 1회 알림이 이번 달에는 사라집니다.</span>`}</p></details>`;}
