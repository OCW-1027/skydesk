/* SkyDesk Revenue — 화면 공통: 상태 · 사용자 · 도우미 · 그래프 (v0.4) */
(function(){
'use strict';
const RV=window.RV,{ROUTES,AG,ENT,AP,dstr,ymOf,ymFirst,ymLast,dowOf,AI}=RV;
const U=window.UI={};
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const N=v=>Math.round(v).toLocaleString('ko-KR').replace('-','−');
const W=v=>N(v)+'원';
const WK=v=>{const a=Math.abs(v),s=v<0?'−':'';if(a>=1e8)return s+(a/1e8).toFixed(a>=1e10?0:1).replace(/\B(?=(\d{3})+(?!\d))/g,',')+'억 원';if(a>=1e4)return s+Math.round(a/1e4).toLocaleString('ko-KR')+'만 원';return s+Math.round(a).toLocaleString('ko-KR')+'원';};
const DW='일월화수목금토';
const qs=new URLSearchParams(location.search);
const now=new Date(),ASOF=/^\d{4}-\d{2}-\d{2}$/.test(qs.get('asof')||'')?qs.get('asof'):now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
const YA=ASOF.slice(0,4);
const md=n=>{const s=dstr(n);return s.slice(0,4)===YA?s.slice(5):s;},mdw=n=>md(n)+' ('+DW[dowOf(n)]+')',ymK=m=>(m%12+1)+'월',ymL=m=>Math.floor(m/12)+'년 '+(m%12+1)+'월';
const pc=(a,b)=>b?(a/b*100).toFixed(1)+'%':'—';
const apN=c=>AP[c].nm,rtN=rt=>'인천 – '+apN(ROUTES[rt].b);
/* 조사 선택: 받침 유무에 따라 이/가 · 을/를 · 은/는 · 과/와 · 으로/로 (숫자 · 영문 끝 글자는 읽는 소리 기준) */
const jong=w=>{const c=String(w).replace(/[\s)」』"']+$/,'').slice(-1),k=c.charCodeAt(0);if(k>=0xAC00&&k<=0xD7A3)return (k-0xAC00)%28;return ({0:21,1:8,3:16,6:1,7:8,8:8,L:8,M:16,N:4,R:8,l:8,m:16,n:4,r:8})[c]||0;};
const josa=(w,pair)=>{const j=jong(w),p=pair.split('/');return w+(pair==='으로/로'?(j&&j!==8?'으로':'로'):j?p[0]:p[1]);};
Object.assign(U,{$,$$,esc,N,W,WK,md,mdw,ymK,ymL,pc,apN,rtN,DW,josa});

/* 용어 설명 */
const GL=U.GL={
  '선수금':'항공권 판매 대금 중 아직 운송을 제공하지 않은 금액입니다. 회사의 수익이 아닌 부채이며, 승객이 탑승한 날 수익으로 전환합니다.',
  '쿠폰':'항공권 한 장에 포함된 구간 하나입니다. 왕복 항공권은 쿠폰 2장, 인천 환승 왕복은 4장이며, 수익은 쿠폰별로 탑승일에 인식합니다.',
  '탑승 자료':'공항 수속 시스템이 편별로 송신하는 탑승 · 노쇼 명단입니다. 이 자료가 수신되어야 선수금을 수익으로 전환할 수 있습니다.',
  '예수금':'승객에게서 징수해 공항 · 정부에 대신 납부하는 세금과 공항료입니다. 회사의 수익이 아닙니다.',
  '매출채권':'항공권은 판매했으나 정산처(BSP · 카드사 · 판매사)에서 아직 입금되지 않은 금액입니다.',
  '정산처':'판매 대금을 취합해 항공사 계좌로 입금하는 기관입니다. BSP, 카드사, 간편결제, 해외 카드(PG), 제휴 판매사, 총판이 해당합니다.',
  'BSP':'항공사와 여행사 간 항공권 대금을 일괄 정산하는 IATA의 정산 제도입니다. 여행사 판매분은 BSP가 주기별로 취합해 입금합니다. 미국은 ARC가 같은 역할을 합니다.',
  'ADM':'여행사가 운임 · 수수료 · 규정을 잘못 적용한 경우 항공사가 차액을 청구하는 문서(Agency Debit Memo)입니다. 반대로 환급할 때는 ACM을 발행합니다.',
  'ACM':'항공사가 여행사에 돌려줄 금액을 확정하는 문서(Agency Credit Memo)입니다. 여행사가 더 정산한 금액이나 수금한 ADM의 철회분을 환급할 때 발행하며, BSP의 다음 정산에서 차감됩니다.',
  '지불 거절':'카드 회원이 거래를 부인해 카드사가 가맹점(항공사)에 지급한 대금을 되가져가는 것(차지백)입니다. 기한 안에 소명 자료를 내면 다시 입금받을 수 있고, 받아들여지지 않으면 손실로 확정합니다.',
  '무효':'발권 당일에 항공권을 없던 것으로 처리하는 것(VOID)입니다. 판매로 보지 않으므로 대금도 수익도 생기지 않고, 무효 기록만 남습니다.',
  '교환 발권':'이미 발행한 항공권을 탑승일 변경 등으로 새 항공권 번호로 다시 발행하는 것입니다. 원 항공권의 운임을 이어받으며, 원 항공권 번호가 함께 기록됩니다.',
  '운임 차액':'탑승일을 운임이 더 높은 시기로 바꿀 때 새 운임과 원래 운임의 차이만큼 추가로 받는 금액입니다. 변경 수수료와는 별개이며, 바뀐 구간의 탑승일에 여객 수입으로 인식합니다.',
  '운임 배분':'여러 항공사가 이어 운송하는 항공권의 운임을 구간별로 나누는 일입니다. 항공사끼리 맺은 특별 배분 협정(SPA)이 있으면 그 요율을, 없으면 다자간 배분 협정(MPA)의 구간 배분 계수로 통운임을 나눕니다.',
  'MPA · SPA':'MPA는 여러 항공사가 함께 따르는 다자간 배분 협정으로, 통운임을 구간 배분 계수(PF) 비례로 나눕니다. SPA는 두 항공사가 따로 맺은 특별 배분 협정으로, 구간별 정액이나 정률을 정하며 MPA보다 먼저 적용합니다.',
  'AWB':'화물 운송장(Air Waybill)입니다. 화물 한 건의 구간 · 중량 · 요율 · 운임을 적은 문서로, 여객의 항공권에 해당합니다.',
  'CASS':'항공사와 화물 대리점 사이의 화물 운임을 모아서 정산하는 제도(Cargo Accounts Settlement System)입니다. 여객의 BSP에 해당합니다.',
  'CCA':'화물 운임 정정 통지(Cargo Charges Correction Advice)입니다. 재계량 등으로 운송장의 운임이 달라지면 차액을 대리점에 정정 청구하는 문서입니다.',
  '마일리지 이연수익':'회원이 적립한 마일리지만큼 나중에 보너스 항공권을 내줄 의무를 부채로 둔 금액입니다. 탑승일에 여객 수입에서 덜어 두었다가 보너스 항공권 탑승 때 수익으로 돌립니다.',
  '상품권 선수금':'판매한 상품권 가운데 아직 쓰이지 않은 잔액입니다. 고객이 항공권을 살 때까지 부채로 둡니다.',
  '만료 수입 추정':'노쇼 뒤 환불되지 않고 유효기간이 끝날 것으로 예상되는 항공권 금액을 만료일 전에 미리 수익으로 인식하는 회계 추정입니다. 과거 만료율을 근거로 하며, 추정이므로 매월 다시 계산합니다.',
  '입금 대조':'청구한 금액과 실제 입금된 금액을 건별로 맞춰 보는 업무입니다(실무에서는 「정산 대사」라고도 합니다).',
  '노쇼':'예약 후 탑승하지 않은 경우입니다. 해당 금액은 환불하거나 유효기간이 만료될 때까지 선수금으로 유지합니다.',
  '승인 번호':'단체 · 프로모션 · 상용 계약 · 임직원 우대 등 공시 운임보다 낮은 운임이나 무상으로 발권할 수 있도록 영업이 발행하는 번호입니다(AUTH 코드). 발권할 때 항공권에 적으며, 등급 · 지역 · 노선 · 판매처 · 탑승 기간 · 승인 운임 · 발권 한도 조건이 적용됩니다.',
  '만료 항공권 수입':'유효기간(발권일부터 1년)이 지나도록 사용 · 환불되지 않은 항공권의 금액입니다. 만료일에 수익으로 인식합니다.',
  '심사':'발권 · 변경 · 환불 건을 운임표와 규정에 따라 재계산하여 과소 징수 건을 적발하는 업무입니다.',
  '유류할증료':'유가에 따라 운임과 별도로 징수하는 금액입니다. 발권 월의 금액표를 적용합니다.',
  '코스트센터':'금액이 귀속되는 부서 단위입니다. 판매를 하는 수익 부서와 비용만 부담하는 비용 부서로 나누고, 판매액 · 수수료 · 할인 · 과부족 · 심사 금액을 부서 코드표의 규칙에 따라 부서별로 집계합니다.',
  '공시 운임':'일반에 공개된 정상 운임입니다. 승인 번호가 없으면 이 금액보다 낮게 판매할 수 없습니다.',
  '마감':'한 달의 자료가 모두 수신되고 서로 일치하는지 확인한 뒤 해당 월의 수치를 확정하는 업무입니다. 마감 후 변동분은 익월 조정으로 처리합니다.',
  '이원':'외국에서 출발해 인천에서 환승한 뒤 제3국으로 가는 여정입니다. 두 구간을 묶은 이원 운임(통과 운임)을 적용하고, 수익은 구간 거리에 비례해 쿠폰별로 배분합니다.',
  '인터라인':'자사 항공권에 타사 운항 구간을 포함해 판매하거나, 타사 항공권 소지 승객을 자사 편에 탑승시키는 연결 운송입니다. 운송한 항공사가 발권한 항공사에 해당 구간 금액을 청구합니다.',
  '공동운항':'한 항공사가 운항하는 편에 다른 항공사가 자사 편명을 부여해 판매하는 방식(코드셰어)입니다. 정산은 인터라인과 같은 절차로 처리합니다.',
  '타사 정산':'항공사 간 청구액과 피청구액을 월 단위로 상계해 순액만 정산하는 절차입니다. IATA 정산소(ICH)를 이용합니다.',
  '판매 보고':'판매 부서(본사 발권 · 예약센터 · 지점)가 영업일마다 작성하는 일일 판매 보고(DSR, Daily Sales Report)입니다. 현금 · 계좌이체 수납분의 실사액과 은행 입금 내역을 보고하고 통장 사본을 첨부합니다. 카드 결제분은 카드 승인 자료에서 자동으로 반영하므로 입력하지 않습니다.',
  'DSR':'일일 판매 보고(Daily Sales Report)입니다. 판매 부서 작성 → 부서장 결재 → 본사 수입관리 담당자 검증 · 승인 순서로 처리하며, 승인해야 현금 입금이 장부에 확정됩니다.',
  '과부족':'현금 실사액(실제 입금액)이 시스템상 현금 순수납액과 다른 경우의 차액입니다. 부족액은 변상 입금을 요청하거나 손익으로 처리합니다.',
  '결재':'작성한 문서를 상급자가 검토해 승인하는 절차입니다. DSR은 부서장이 결재한 뒤 본사 수입관리팀으로 접수됩니다.',
  '직무 분리':'한 사람이 업무의 시작부터 확정까지 혼자 처리할 수 없도록 권한을 나누는 내부통제 원칙입니다. 예: 계정 · 권한을 관리하는 사람은 업무 처리 권한을 갖지 않고, ADM을 발행하는 사람과 입금 차액을 정리하는 사람을 분리합니다.',
  '역할':'업무 영역별 권한(없음 · 조회 · 처리)의 묶음입니다. 사용자에게는 권한을 직접 부여하지 않고 역할을 지정하며, 역할의 권한을 변경하면 그 역할의 모든 사용자에게 적용됩니다.'};
const T=U.T=(k,txt)=>`<button type="button" class="term" data-act="term" data-k="${k}">${txt||k}</button>`;

/* 표: cols = [{h, a:'r'|'c', cls}], rows = [[cell…]] — 휴대폰에서는 카드형으로 전환 */
U.tbl=(cols,rows,o)=>{o=o||{};const td=(c,j)=>{const a=cols[j]||{};if(c&&c.raw)return c.raw;return `<td data-l="${esc((a.h||'').replace(/<br>/g,' '))}" class="${a.a==='r'?'num ':a.a==='c'?'c ':''}${a.cls||''}">${c==null?'':c}</td>`;};
  return `<div class="tw"><table class="${o.cls||'rsp'}"><thead><tr>${cols.map(c=>`<th${c.w?` style="width:${c.w}"`:''} class="${c.cls||''}">${c.h}</th>`).join('')}</tr></thead><tbody>${
    rows.length?rows.map(r=>`<tr class="${r.go?'go ':''}${r.cls||''}"${r.go?` data-go="${r.go}" tabindex="0"`:''}>${(r.c||r).map((c,j)=>td(c,j)).join('')}</tr>`).join(''):`<tr><td colspan="${cols.length}" class="c mut full" style="padding:22px;text-align:center!important">${o.empty||'해당 자료가 없습니다.'}</td></tr>`}</tbody>${
    o.foot?`<tfoot><tr>${o.foot.map((c,j)=>td(c,j)).join('')}</tr></tfoot>`:''}</table></div>`;};
U.segSel=(key,opts,cur)=>`<div class="seg-sel" role="group">${opts.map(o=>`<button type="button" data-act="set" data-k="${key}" data-v="${o[0]}" class="${String(o[0])===String(cur)?'on':''}" aria-pressed="${String(o[0])===String(cur)}">${o[1]}${o[2]!=null?`<b>${o[2]}</b>`:''}</button>`).join('')}</div>`;
U.sel=(key,opts,cur,lab)=>`<select data-set="${key}" aria-label="${lab||''}">${opts.map(o=>`<option value="${o[0]}"${String(o[0])===String(cur)?' selected':''}>${esc(o[1])}</option>`).join('')}</select>`;
/* 금액 구성 띠: segs = [{nm, v, c}] */
U.band=(segs,o)=>{o=o||{};const tot=segs.reduce((s,x)=>s+Math.max(0,x.v),0)||1,f=o.fmt||WK;
  return `<div class="band ${o.cls||''}" role="img" aria-label="${esc(segs.map(x=>x.nm+' '+W(x.v)).join(', '))}">${segs.filter(x=>x.v>0).map(x=>`<span class="seg ${x.c||''}${x.v/tot>(o.min||.13)?'':' nl'}" style="flex:${Math.max(.002,x.v/tot)} 1 0" data-tip="${esc(x.nm)} ${W(x.v)} (${pc(x.v,tot)})">${x.v/tot>(o.min||.13)?`<b>${x.nm}</b><i>${f(x.v)}</i>`:''}</span>`).join('')}</div>`+
    (o.key===false?'':`<ul class="bandk">${segs.map(x=>`<li><span class="chip ${x.c||''}"${x.c?'':' style="border:1.5px solid #c4cfca"'}></span>${x.nm} <b>${f(x.v)}</b><em>${pc(x.v,tot)}</em></li>`).join('')}</ul>`);};
/* 가로 막대: rows = [{nm, sub, v, note, tip}] */
U.hbars=(rows,o)=>{o=o||{};const max=o.max||Math.max(1,...rows.map(r=>r.v)),f=o.fmt||WK;
  return `<div class="hb${o.cls?' '+o.cls:''}">${rows.map(r=>`<div class="hbr" tabindex="0" data-tip="${esc(r.nm)} ${W(r.v)}${r.tip?' · '+esc(r.tip):''}"><span class="hbl">${r.nm}${r.sub?`<em>${r.sub}</em>`:''}</span><span class="hbt"><i style="width:${Math.max(.6,r.v/max*100)}%"></i></span><span class="hbv"><b>${f(r.v)}</b>${r.note?`<em>${r.note}</em>`:''}</span></div>`).join('')}</div>`;};
/* 세로 막대(시계열): pts = [{v, x(축 글자), tip, dim}] */
const nice=v=>{if(v<=0)return 1;const p=Math.pow(10,Math.floor(Math.log10(v))),m=v/p;for(const s of [1,1.5,2,3,4,5,6,8,10])if(m<=s)return s*p;return 10*p;};
const tickK=v=>v>=1e8?(v/1e8).toFixed(v%1e8?1:0)+'억':v>=1e4?Math.round(v/1e4).toLocaleString('ko-KR')+'만':String(Math.round(v));
U.cols=(pts,o)=>{o=o||{};const max=nice(Math.max(1,...pts.map(p=>p.v)));
  return `<div class="cc${o.cls?' '+o.cls:''}" style="--h:${o.h||180}px"><div class="ccy"><span>${tickK(max)}</span><span>${tickK(max/2)}</span><span>0</span></div><div class="ccp">${pts.map(p=>`<span class="col${p.dim?' dim':''}" data-tip="${esc(p.tip)}">${p.lab?`<b>${p.lab}</b>`:''}<i style="height:${Math.max(p.v>0?1:0,p.v/max*100)}%"></i></span>`).join('')}</div><div class="ccx">${pts.map(p=>`<span>${p.x||''}</span>`).join('')}</div></div>`;};
U.dl=(name,rows)=>{const csv='﻿'+rows.map(r=>r.map(c=>{c=String(c==null?'':c);return /[",\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c;}).join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);};

/* 상태 */
const KEY='sdr-state-v5';
const A=U.A={D:null,S:null,L:null,adm:null,fs:null,undo:null,ASOF};
const P=U.P={dsr:{n:7,m:null,all:0},dash:{m:null},gn:60,rp2:{fday:null},flowM:null,in:{tab:'data'},tx:{q:'',t:'',cont:'',rt:'',sm:'',st:'',per:'',n:40},au:{tab:'new',rule:'',n:30},st:{ent:''},cl:{m:null},rp:{k:'chart',m:null,day:null},un:{}};
/* 저장본마다 표지(rev)를 붙여, 다른 탭이 그사이 저장했는지 알아냄(v0.11.1, R15-01) */
let REV=null,RG=null;   /* RG: 이 탭이 읽은 저장본의 초기화 세대(v0.20.6, R44-04) */
const parseS=o=>{const S=Object.assign(RV.newState(),o.S),c0=RV.newCfg();S.cfg=Object.assign(c0,S.cfg||{});S.cfg.menu=Object.assign(RV.newCfg().menu,S.cfg.menu||{});return S;};
function loadS(){try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&o.asof===ASOF&&o.S){REV=o.rev||null;RG=o.rg||null;const S=parseS(o);BASE=JSON.stringify(S);seen(S);return S;}}catch(e){}REV=null;const S=RV.newState();BASE=JSON.stringify(S);return S;}
/* v0.20.4(R42-03): 쌓기 목록(처리 기록 · 관리 이력 · 접속 · 공휴일 변경)에 새로 생긴 항목마다 발생 표지(_n)를 붙임 —
   내용이 같은 새 항목도 서로 · 기준 항목과 구별되어, 200건이 찬 목록에서 같은 추가 · 해제를 되풀이해도 합칠 때 사라지지 않음.
   저장본에서 읽은 항목은 「본 항목」으로 기억(SEEN)하고, 저장할 때 아직 못 본 항목에만 표지를 붙임(어느 처리 경로든) */
const SEEN=new WeakSet();let NSEQ=0;
const logArrs=S=>{const out=[];for(const p of window.RVPOP.LOGP){let x=S;for(const k of p.split('.')){x=x&&x[k];}if(Array.isArray(x))out.push(x);}return out;};
function seen(S){try{for(const a of logArrs(S))for(const e of a)if(e&&typeof e==='object')SEEN.add(e);}catch(x){}}
function stampNew(S){try{for(const a of logArrs(S))for(const e of a)if(e&&typeof e==='object'&&!SEEN.has(e)){if(e._n==null)e._n=(++NSEQ).toString(36)+'.'+TABID.slice(-6);SEEN.add(e);}}catch(x){}}
/* v0.19.0 — 저장 세대 확인(④) · v0.20.1(GPT 39차 R39-01): 탭 공통 잠금(Web Locks 'sdr-state-v5-save') 안에서 저장본 표지(rev) 읽기 → 비교 → 합치기 → 쓰기를 한 덩어리로.
   여러 탭의 저장이 잠금 순서대로 하나씩 실행되므로, 한 탭이 읽고 쓰는 사이에 다른 탭이 끼어들어 저장한 기록이 사라지지 않음.
   표지가 다르면(다른 탭이 먼저 저장) 덮어쓰지 않고 BASE(이 탭이 마지막으로 읽거나 저장한 상태) 기준으로 기록 단위 3-방향 합치기(RVPOP.merge3) 뒤 저장 · 다시 집계.
   저장이 끝나기 전(PEND)에는 다른 탭 저장분 불러오기(U.sync)를 미룸 — 끝나면 합쳐짐. 성공 안내(done) · 새 창 알림은 저장이 확정된 뒤.
   잠금을 쓸 수 없는 브라우저는 바로 실행. 창을 닫을 때 남은 저장은 바로 실행. 보기 전용 창(POP)은 저장하지 않음(false) */
let BASE=null,MERGE=0,PEND=0,SAVEP=Promise.resolve(true),TQ=null;   /* TQ: 저장 확정 전에 들어온 안내(마지막 것) — 저장 뒤 표시 */
const LOCKN='sdr-state-v5-save',PK='sdr-pend-',TABID=Math.random().toString(36).slice(2,10);
/* v0.20.2(R40-03): 처리 순서(ord · iord · aord · rord · cord …)는 저장본(다른 탭)의 최신 카운터 뒤로 다시 매김 — 두 탭의 새 처리에 같은 순서가 붙지 않게 */
function renum(o,b0,off){if(!off)return;const w=x=>{if(Array.isArray(x)){x.forEach(w);return;}if(!x||typeof x!=='object')return;for(const k in x){const v=x[k];if(/ord$/.test(k)&&typeof v==='number'&&v>b0)x[k]=v+off;else if(v&&typeof v==='object')w(v);}};
  for(const k in o){if(k==='clk'||k==='log'||k==='cfg')continue;w(o[k]);}if(typeof o.clk==='number')o.clk+=off;}
function mergeIn(base,ours,th){const b0=base.clk||0,t0=th.clk||0,o0=ours.clk||0;if(o0>b0&&t0>b0)renum(ours,b0,t0-b0);return window.RVPOP.merge3(base,ours,th);}
/* v0.20.2(R40-01): 창을 닫을 때 저장이 남아 있으면 공유 저장본에는 쓰지 않고(잠금 없이 쓰지 않음) 이 탭의 「남은 저장」만 따로 적어 둠 —
   다른 탭(또는 다음에 열 때)이 잠금 안에서 저장본과 합침 */
/* v0.20.3(R41-01): 남은 저장은 저장본 쓰기가 성공한 뒤에만 지움(absorb는 합칠 것만 돌려줌 · 지우지 않음).
   다시 시도할 때 두 번 합치지 않도록 저장본 묶음에 처리한 남은 저장 표지(pd, 최근 50건)를 함께 적음 */
const pendKeys=()=>{const ks=[];try{for(let k=0;k<localStorage.length;k++){const x=localStorage.key(k);if(x&&x.indexOf(PK)===0)ks.push(x);}}catch(e){}return ks;};
function absorb(st){const done=[];let n=0;try{const pd=Array.isArray(st.pd)?st.pd:(st.pd=[]);
  for(const k of pendKeys()){let j=null;try{j=JSON.parse(localStorage.getItem(k)||'null');}catch(e){}done.push(k);
    if(!j||j.asof!==ASOF||!j.S||j.base==null)continue;const id=j.id||(k+':'+(j.t||0));if(pd.indexOf(id)>=0)continue;
    /* v0.20.6: 그 탭의 마지막 저장이 이미 확정됐으면(저장 번호 sid가 저장본에 있음) 다시 합치지 않음(R44-01) · 남긴 뒤 초기화됐으면 버림(R44-04) */
    if(j.sid&&Array.isArray(st.sd)&&st.sd.indexOf(j.sid)>=0)continue;
    if((j.rg||null)!==(st.rg||null))continue;
    st.S=mergeIn(JSON.parse(j.base),j.S,st.S);pd.push(id);st.rev='pend';n++;}
  trimPd(pd);}catch(e){}return {done,n};}
/* v0.20.4(R42-02): 처리 표지는 최근 50건으로 자르되, 열쇠가 아직 남아 있는 남은 저장의 표지는 지우기가 확인될 때까지 자르지 않음 */
function trimPd(pd){if(pd.length<=50)return;const live=new Set();for(const k of pendKeys()){try{const j=JSON.parse(localStorage.getItem(k)||'null');if(j)live.add(j.id||(k+':'+(j.t||0)));}catch(e){}}
  let extra=pd.length-50;for(let i=0;i<pd.length&&extra>0;){if(live.has(pd[i])){i++;continue;}pd.splice(i,1);extra--;}}
const dropKeys=ks=>{for(const k of ks){try{localStorage.removeItem(k);}catch(e){}}};
/* 실패 뒤: 지금 공유 저장본을 다시 읽어 화면 · 저장 세대 표지(REV · BASE)를 맞춤(R41-06) */
/* v0.20.4(R42-01): 실패 복구 · 합치기로 현재 사용자가 바뀌면 일반 동기화와 같게 — 작성 중 판매 보고 보관 · 사용자 세대 증가 · 열린 입력 창 닫기(이전 사용자의 양식으로 처리 못 하게) */
const meBefore=nx=>{const me0=A.S&&A.S.me;if(nx!==undefined&&nx!==me0&&U.dsrPark)try{U.dsrPark();}catch(x){}return me0;};
const meAfter=me0=>{if(A.S.me===me0)return false;U.meGen++;A.dsrEdit=null;try{if(!$('#sheet').hidden)U.sheetX();}catch(x){}return true;};
function fromStored(meS){let uc=false;try{let nx;try{nx=(JSON.parse(localStorage.getItem(KEY)||'null')||{S:{}}).S.me;}catch(x){}const me1=meBefore(nx),me0=meS!==undefined?meS:me1;   /* meS: 저장을 시작할 때의 사용자(합치기로 이미 바뀌었어도 그 전 기준) */
  A.S=loadS();A.undo=null;uc=meAfter(me0);U.syncUsers();recalc();if(A.D)U.render();}catch(x){}return uc;}
/* v0.20.6(R43-01 · R44-01 · R44-02): 저장의 확정은 localStorage 한 곳(사본 · 준비값 없음).
   localStorage는 다른 탭의 쓰기가 늦게 보일 수 있으므로(Chromium), 쓸 때마다 IndexedDB 「sdr-state」에 확정 표지 {rev, n, legacy}만 남김.
   잠금 안에서는 확정 표지를 읽고, localStorage 값이 그 표지만큼 새것이 될 때까지(저장 세대 n ≥ 표지 n) 기다린 뒤 합치기 · 쓰기.
   n이 없는 값(이전 판 탭의 저장)은 표지의 legacy 목록(이미 넘어선 이전 판 값)에 없을 때만 새것으로 봄. 표지 쓰기는 확정 뒤 — 실패해도 값이 표지보다 새것이라 문제없음 */
const SDB=(()=>{let p=null;
  const open=()=>p||(p=new Promise(res=>{try{if(!window.indexedDB||window.RVPOP.on)return res(null);const r=indexedDB.open('sdr-state',1);
    r.onupgradeneeded=()=>{try{r.result.createObjectStore('kv');}catch(e){}};
    r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{try{d.close();}catch(e){}p=null;};res(d);};r.onerror=e=>{try{e.preventDefault();}catch(x){}res(null);};r.onblocked=()=>res(null);}catch(e){res(null);}}).then(d=>{if(!d)p=null;return d;}));
  const tx=async(mode,fn)=>{const d=await open();if(!d)return undefined;return new Promise(res=>{try{const t=d.transaction('kv',mode),q=fn(t.objectStore('kv'));
    t.oncomplete=()=>res(mode==='readonly'?(q.result===undefined?null:q.result):true);t.onerror=t.onabort=()=>res(mode==='readonly'?undefined:false);}catch(e){res(mode==='readonly'?undefined:false);}});};
  /* 표지: {rev, n, legacy[]} — 이전 판(v0.20.5)이 남긴 상태 전체도 rev · n만 읽음 */
  const get=async()=>{const v=await tx('readonly',st=>st.get(KEY));if(v===undefined)return undefined;if(v==null)return null;try{const o=typeof v==='string'?JSON.parse(v):v;return o?{rev:o.rev||null,n:o.n==null?null:o.n,legacy:Array.isArray(o.legacy)?o.legacy:[]}:null;}catch(e){return null;}};
  const set=t=>tx('readwrite',st=>st.put(JSON.stringify(t),KEY));
  /* put(js): 상태 JSON을 그대로 확정했다고 표지만 맞춤(시험 · 저장 상태 되돌리기용) */
  const put=js=>{let o=null;try{o=JSON.parse(js||'null');}catch(e){}return o?set({rev:o.rev||null,n:o.n==null?null:o.n,legacy:[]}):tx('readwrite',st=>st.delete(KEY));};
  return {get,set,put};})();
U.sdb=SDB;U.lastSid=()=>LASTSID;
const pj=js=>{try{const o=JSON.parse(js||'null');return o&&o.asof===ASOF&&o.S?o:null;}catch(e){return null;}};
const lsGet=()=>{try{return pj(localStorage.getItem(KEY));}catch(e){return null;}};
const fresh=(lo,T)=>{if(!T||T.n==null||!lo)return true;if(lo.n!=null)return lo.n>=T.n;return (T.legacy||[]).indexOf(lo.rev)<0&&lo.rev!==T.rev;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* 잠금 안 읽기: 확정 표지만큼 새 값이 보일 때까지(최대 3초) */
async function readTx(){const T=await SDB.get();const t0=Date.now();let lo=lsGet();
  while(!fresh(lo,T)){if(Date.now()-t0>3000)return {o:lo,T,stale:true};await sleep(25);lo=lsGet();}
  return {o:lo,T:T||null};}
const newRev=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
let SSEQ=0,LASTSID=null;   /* 저장 번호(sid): 이 탭의 마지막 처리에 해당하는 저장 */
/* 저장 1단계(동기): 남은 저장 합치기 · 다른 탭이 먼저 저장했으면 기록 단위로 합침. 처리할 수 없으면 c.rej */
function prep(opt,o,T){if(!(o&&o.asof===ASOF&&o.S))o={asof:ASOF,rev:REV,S:JSON.parse(BASE||JSON.stringify(A.S)),n:0,rg:RG};
  const c={opt,o,me0:A.S&&A.S.me,merged:false};
  /* R44-04: 이 탭이 읽은 뒤 다른 탭이 데모를 초기화했으면 이 탭의 처리는 이전 세대 — 합치지 않음 */
  if(!opt.reset&&BASE!=null&&(o.rg||null)!==(RG||null)){c.rej='reset';return c;}
  /* R44-03: ADM 처리는 최신 확정본의 상태가 처리 시작 때와 같을 때만 */
  if(!opt.reset&&(o.rev||null)!==REV&&A.PRE&&A.PRE.length){try{const So=parseS(o);for(const q of A.PRE){const f=(A.fs||[]).find(x=>x.id===q.id);if(f&&RV.admState(A.D,So,f).st!==q.from){c.rej='adm';return c;}}}catch(e){}}
  c.ab=opt.reset?{done:pendKeys(),n:0}:absorb(o);   /* 데모 초기화(R41-03): 합치지 않고 덮어씀 · 남은 저장도 버림(성공한 뒤에만 지움) */
  if(!opt.reset&&(o.rev||null)!==REV&&BASE!=null){   /* 다른 탭이 먼저 저장(또는 닫힌 탭의 남은 저장) → 합침 */
    const th=parseS(o),m=mergeIn(JSON.parse(BASE),JSON.parse(JSON.stringify(A.S)),JSON.parse(JSON.stringify(th)));
    meBefore(m.me);A.S=parseS({S:m});seen(A.S);c.merged=true;MERGE++;}
  const sd=(Array.isArray(o.sd)?o.sd:[]).slice(-199);if(LASTSID&&!opt.reset)sd.push(LASTSID);
  c.t0=Date.now();c.rev=newRev();c.n=Math.max(o.n||0,(T&&T.n)||0)+1;c.rg=opt.reset?newRev():(o.rg||null);
  c.js=JSON.stringify({asof:ASOF,rev:c.rev,S:A.S,pd:opt.reset?[]:(o.pd||[]),sd:opt.reset?[]:sd,n:c.n,rg:c.rg});
  const lg=(T&&T.legacy)||[];c.tok={rev:c.rev,n:c.n,legacy:(c.o.n==null&&c.o.rev&&lg.indexOf(c.o.rev)<0?lg.concat([c.o.rev]):lg).slice(-20)};
  return c;}
let RT=0;   /* 마지막 초기화가 확정된 시각 */
/* 저장 3단계(동기): 확정 뒤 정리 · 안내 */
function done(c){const opt=c.opt;if(opt.reset)RT=c.t0||Date.now();REV=c.rev;RG=c.rg;BASE=JSON.stringify(A.S);seen(A.S);A.PRE=[];
  dropKeys(c.ab.done);   /* 저장이 확정된 뒤에만 남은 저장을 지움 */
  if(U.popSaved)U.popSaved();
  if(opt.after)try{opt.after(true);}catch(x){}
  const q=TQ;TQ=null;
  if(c.merged){A.undo=null;const uc=meAfter(c.me0);U.syncUsers();recalc();U.syncHooks.forEach(f=>{try{f();}catch(e){}});if(A.D)U.render();
    toastNow(uc?'다른 탭에서 바꾼 사용자로 합쳐 저장했습니다. 이전 사용자의 입력 창은 닫았습니다.':c.ab.n?'닫힌 탭에 남아 있던 처리를 합쳐 저장했습니다.':'다른 탭에서 먼저 저장한 내용과 기록 단위로 합쳐 저장했습니다.');}
  else if(q)toastNow(q[0],q[1]);
  return true;}
/* 실패 · 거절: 이 탭의 처리를 버리고 방금 읽은 최신 저장본(o)으로 되돌린 뒤 알림(R40-07 · R41-06 · R42-01 · R44-03 · R44-04) */
const RJT={adm:'다른 탭에서 이 ADM의 상태가 먼저 바뀌어 방금 처리는 반영하지 않았습니다. 최신 화면에서 다시 확인해 주십시오.',reset:'다른 탭에서 데모를 초기화해 방금 처리는 반영하지 않았습니다.',stale:'다른 탭의 저장이 아직 이 탭에 보이지 않아 저장하지 않았습니다. 잠시 뒤 다시 처리하십시오.'};
function fail(opt,o,me0,why){TQ=null;let uc=false;A.PRE=[];
  try{if(o&&o.asof===ASOF&&o.S){meBefore(o.S.me);REV=o.rev||null;RG=o.rg||null;A.S=parseS(o);BASE=JSON.stringify(A.S);seen(A.S);A.undo=null;uc=meAfter(me0);U.syncUsers();recalc();if(A.D)U.render();}else uc=fromStored(me0);}catch(x){}
  if(opt.after)try{opt.after(false);}catch(x){}
  if(why&&RJT[why]&&!opt.reset){toastNow(RJT[why]);return false;}
  if(uc&&!opt.reset){toastNow('저장하지 못했습니다. 방금 처리는 반영되지 않았고, 다른 탭에서 바꾼 사용자로 화면을 다시 표시했습니다(이전 사용자의 입력 창은 닫음).');return false;}
  toastNow(opt.reset?'초기화하지 못했습니다. 브라우저 저장 공간을 확인하십시오. 기존 자료와 첨부는 그대로입니다.':'저장하지 못했습니다. 브라우저 저장 공간을 확인하십시오. 방금 처리는 반영되지 않았습니다.');return false;}
/* 잠금이 없는 브라우저: localStorage만, 동기 */
function saveRun(opt){opt=opt||{};const me0=A.S&&A.S.me;const o=lsGet();
  try{const c=prep(opt,o&&JSON.parse(JSON.stringify(o)),null);if(c.rej)return fail(opt,o,me0,c.rej);localStorage.setItem(KEY,c.js);return done(c);}catch(e){return fail(opt,o,me0);}}
/* 잠금 안: 확정 표지로 최신 값을 확인한 뒤 합치기 · 쓰기(확정) · 표지 */
async function saveRunL(opt){opt=opt||{};const me0=A.S&&A.S.me;let r=null;
  try{r=await readTx();if(r.stale)return fail(opt,null,me0,'stale');
    const c=prep(opt,r.o&&JSON.parse(JSON.stringify(r.o)),r.T);   /* 읽은 값(o)은 실패 때 되돌릴 기준으로 그대로 둠 */
    if(c.rej)return fail(opt,r.o,me0,c.rej);
    localStorage.setItem(KEY,c.js);   /* 확정 */
    try{await SDB.set(c.tok);}catch(x){}
    return done(c);}
  catch(e){return fail(opt,r&&r.o,me0);}}
/* 저장: 잠금이 있으면 잠금 안에서(결과는 U.saveWait), 없으면 바로 실행해 결과(true/false)를 돌려줌. 보기 전용 창은 false */
function saveS(opt){if(window.RVPOP.on)return false;
  stampNew(A.S);if(!(opt&&opt.reset))LASTSID=TABID+':'+(++SSEQ).toString(36);PEND++;const fin=()=>{PEND=Math.max(0,PEND-1);};
  if(navigator.locks&&navigator.locks.request){SAVEP=navigator.locks.request(LOCKN,async()=>{try{return await saveRunL(opt);}finally{fin();}}).catch(()=>{fin();return false;});return true;}
  let ok=false;try{ok=saveRun(opt);}finally{fin();}return ok;}
window.addEventListener('pagehide',()=>{if(PEND>0&&!window.RVPOP.on&&BASE!=null){try{localStorage.setItem(PK+TABID,JSON.stringify({asof:ASOF,base:BASE,S:A.S,t:Date.now(),id:TABID+':'+Date.now().toString(36),sid:LASTSID,rg:RG}));}catch(e){}}});
let JW=false;window.addEventListener('pagehide',()=>{if(PEND>0&&!window.RVPOP.on)JW=true;});
window.addEventListener('pageshow',e=>{if(e.persisted&&JW){try{location.reload();}catch(x){}}});   /* 뒤로 가기로 돌아온 탭: 남긴 저장은 다른 탭 · 다시 연 이 탭이 잠금 안에서 합침 — 이 탭은 새로 읽음 */
/* 다른 탭이 닫히며 남긴 저장이 있으면 이 탭이 잠금 안에서 합침 */
window.addEventListener('storage',e=>{if(e.key&&e.key.indexOf(PK)===0&&e.newValue&&A.D&&!window.RVPOP.on)saveS();});
const hasPend=()=>pendKeys().length>0;
/* 부팅 때(잠금 안): 저장본 + 남은 저장 → 저장본 */
async function absorbStored(){try{const r=await readTx();if(r.stale)return;let o=r.o?JSON.parse(JSON.stringify(r.o)):null;if(!o)o={asof:ASOF,rev:null,S:RV.newState(),n:0,rg:null};
  const ab=absorb(o);if(ab.n){const rev=newRev(),n=Math.max(o.n||0,(r.T&&r.T.n)||0)+1;const js=JSON.stringify({asof:ASOF,rev,S:o.S,pd:o.pd,sd:o.sd||[],n,rg:o.rg||null});
    try{localStorage.setItem(KEY,js);}catch(e){return;}   /* v0.20.6: 확정(localStorage)한 뒤에만 남은 저장을 지움 — 실패하면 다음에 열 때 다시 */
    try{await SDB.set({rev,n,legacy:(r.T&&r.T.legacy)||[]});}catch(x){}}
  dropKeys(ab.done);}catch(e){}}
U.saveWait=()=>SAVEP.then(r=>PEND>0?U.saveWait():r);
U.pend=()=>PEND;
U.mergeN=()=>MERGE;
/* v0.19.0: 저장본을 다시 읽음(보기 전용 창에서 이 창 상태가 바뀌었을 때 되돌리기) */
U.rev=()=>REV;
U.reloadS=()=>{A.S=loadS();A.undo=null;U.syncUsers();recalc();};
U.saveS=saveS;
/* 다른 탭이 저장한 최신 상태를 불러옴. 불러왔으면 true. 실행 취소는 옛 상태로 되돌려 다른 탭의 기록을 지울 수 있으므로 버림 */
/* v0.11.7(GPT 21차 R21-01): 사용자 전환 횟수(작업 세대) — 다른 탭 동기화 · 직접 전환 · 시연 · 초기화(이 탭 · 다른 탭, v0.11.8)로 현재 사용자나 데이터가 바뀔 때마다 1씩 늘림.
   첨부 저장이 끝났을 때 고를 때와 값이 다르면(중간에 원래 사용자로 돌아왔더라도) 붙이지 않음 */
U.meGen=0;
U.sync=()=>{if(!A.D||!A.S||PEND>0)return false;try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(!o||o.asof!==ASOF||!o.S||(o.rev||null)===REV)return false;
  const me0=A.S.me;if(o.S.me!==me0&&U.dsrPark)U.dsrPark();   /* R25-02: 사용자가 바뀌면 작성 중인 판매 보고를 먼저 보관 */
  A.S=parseS(o);REV=o.rev||null;RG=o.rg||null;BASE=JSON.stringify(A.S);seen(A.S);A.undo=null;A.PRE=[];if(A.S.me!==me0)U.meGen++;U.syncUsers();recalc();U.syncHooks.forEach(f=>{try{f();}catch(e){}});return true;}catch(e){return false;}};
U.syncHooks=[];   /* v0.13.2(R28-04): 다른 탭 저장분을 불러온 뒤 열린 입력 창의 안내를 새 값으로(입력값은 그대로) */
function recalc(){RV.ccSync(A.S,A.D.M0);RV.authSync(A.D,A.S);if(RV.admNorm(A.D,A.S))saveS();A.fs=RV.admAll(A.D,A.S);A.L=RV.build(A.D,A.S);A.adm=RV.admLedger(A.D,A.S,A.L);A.inC=null;{const c=A.S.cfg;c.cc=Object.assign({add:[],nm:{},off:{},ag:{},up:{},bud:{},bud0:null},c.cc||{});RV.ccBudSeed(A.D,A.S,A.L);}}
U.act=(label,fn,pre)=>{const prev=JSON.stringify(A.S);if(pre)(A.PRE=A.PRE||[]).push(pre);fn(A.S);A.S.v++;(A.S.log=A.S.log||[]).push({t:Date.now(),m:label,u:A.S.me});if(A.S.log.length>300)A.S.log.shift();recalc();A.undo=prev;if(saveS()===false){U.render();return;}U.render();U.toast(label,true);};
U.fst=f=>RV.admState(A.D,A.S,f);
U.liveFs=()=>A.fs.filter(f=>!RV.held(A.D,A.S,f.i));
U.mism=()=>A.L.batches.filter(b=>b.e!==RV.EI.CASH&&(b.st==='short'||b.st==='over'||b.st==='late')&&!b.res);
/* 사용자(가상): 본사 6명 + 판매 부서별 판매 담당 · 부서장 — S.me가 현재 사용자 */
const HQU=RV.HQU0;        // 본사 사용자 표는 엔진과 공유(v0.9.2)
const WNM=['오세린','문가람','배준서','임소율','강다온','윤해솔','서하람','조은별','백시온','남기윤','황예솔','권도윤','송이든','안채린'],MNM=['장민석','류성호','차은석','한지석','고영진','신재헌','노현욱','전상민','허준기','표승민','곽동욱','엄태성','방기현','설우진'];
const BASEU={};HQU.forEach((x,k)=>BASEU[x[0]]={id:x[0],uid:'rv-h'+String(k+1).padStart(2,'0'),nm:x[1],dept:x[2],title:x[3],role:x[4],st:x[5]||'on',base:1});
RV.AGS.BRL.forEach((ag,k)=>{const a=AG[ag],mt=a.id==='CTR'?'센터장':a.id==='HQT'?'파트장':'지점장',c=a.id.toLowerCase();
  BASEU['w'+ag]={id:'w'+ag,uid:'rv-'+c+'-s',nm:WNM[k%WNM.length],dept:a.nm,title:'판매 담당',role:'판매 담당',unit:ag,st:'on',base:1};BASEU['m'+ag]={id:'m'+ag,uid:'rv-'+c+'-m',nm:MNM[k%MNM.length],dept:a.nm,title:mt,role:'부서장',unit:ag,st:'on',base:1};});
U.BASEU=BASEU;U.USERS={};U.HQU=[];
/* 계정 설정(S.cfg)을 반영해 사용자 목록을 다시 구성 — 상태: on 사용 · lock 잠금 · off 사용 중지 */
U.cfg=()=>A.S.cfg;
U.syncUsers=()=>{const c=A.S&&A.S.cfg||RV.newCfg();for(const k in U.USERS)delete U.USERS[k];
  for(const id in BASEU)U.USERS[id]=Object.assign({},BASEU[id],c.us[id]||{});
  for(const x of c.add)U.USERS[x.id]=Object.assign({},x);
  U.HQU=Object.keys(U.USERS).filter(id=>U.USERS[id].unit==null);};
U.unitUsers=ag=>Object.values(U.USERS).filter(u=>u.unit===ag);
/* 권한: 업무 영역별 0 없음 · 1 조회 · 2 처리. 처리 기능이 있는 영역(PROC)만 「처리」를 줄 수 있음 */
const MODK=RV.MODK,PROC={in:1,dsr:1,fare:1,audit:1,settle:1,acct:1,adm:1};
const DEFP=RV.DEFP;
U.APVR={'영업 팀장':1,'본부장':1};           // 운임 기안(승인 번호) 결재 권한이 있는 역할 — 「운임 승인」 처리 권한과 함께
U.APVF=RV.APVF;                // 정정 결재 권한이 있는 역할(심사 처리 권한과 함께)
const ROLES0=Object.keys(DEFP);
U.MODK=MODK;U.PROC=PROC;U.ROLES0=ROLES0;
U.roles=()=>ROLES0.concat(U.cfg().roles);
U.permOf=role=>{const d=DEFP[role]||'1111111111011',o=U.cfg().perm[role]||{},r={};MODK.forEach((m,k)=>r[m]=o[m]!=null?o[m]:+d[k]);return r;};
U.lv=mod=>{const me=U.me();if(me.unit!=null)return mod==='dsr'?2:0;return U.permOf(me.role)[mod]||0;};
/* 직무 분리 규칙: a와 b의 「처리」 권한을 한 역할이 함께 가지면 충돌 */
U.SOD=[{id:'adm',nm:'계정 · 권한 관리 ↔ 업무 처리',a:['adm'],b:['in','dsr','audit','settle','acct'],why:'권한을 부여하는 사람이 그 권한으로 업무까지 처리하면 다른 통제가 모두 무력해집니다.'},
  {id:'au-st',nm:'심사(ADM 발행) ↔ 정산(차액 처리)',a:['audit'],b:['settle'],why:'청구를 발행한 사람이 입금 차액을 손익으로 정리할 수 있으면 미수금을 임의로 없앨 수 있습니다.'},
  {id:'st-ac',nm:'정산 처리 ↔ 월 마감',a:['settle'],b:['acct'],why:'거래를 처리한 사람이 그 결과를 스스로 확정하면 검토 단계가 없어집니다.'},
  {id:'ru-au',nm:'운임 승인(승인 번호 발행) ↔ 심사',a:['fare'],b:['audit'],why:'할인 · 무상의 근거를 만드는 사람이 그 근거로 발권된 항공권까지 심사하면 조건 위반을 스스로 덮을 수 있습니다.'}];
U.sodOf=role=>{const p=U.permOf(role);return U.SOD.filter(r=>r.a.some(m=>p[m]===2)&&r.b.some(m=>p[m]===2));};
U.me=()=>U.USERS[A.S&&A.S.me]||U.USERS.u1;
U.uOf=id=>U.USERS[id]||{nm:'—',dept:'',title:''};
U.canVerify=()=>U.me().unit==null&&U.lv('dsr')>=2;
/* 판매 보고(DSR) 미결 */
U.dsrOpen=()=>RV.dsrOpen(A.D,A.L);
U.dsrRcv=()=>U.dsrOpen().filter(o=>o.st==='rcv');
U.dsrLate=()=>U.dsrOpen().filter(o=>o.st!=='rcv'&&o.st!=='ret'&&o.over>0&&!A.S.dsrq[o.key]);
U.dsrDiff=()=>A.L.batches.filter(b=>b.e===RV.EI.CASH&&(b.st==='short'||b.st==='over')&&!b.res);

/* 할 일 목록(오늘 화면 · 메뉴 건수) */
U.todos=()=>{const {D,S,L}=A,t=[];
  const lm=D.liftMiss.filter(x=>!S.lift[x.id]);
  if(lm.length)t.push({lv:'red',stp:'수신',go:'in',set:'in.tab=data',h:`탑승 자료 ${lm.length}편 미수신`,p:`${lm.map(x=>x.flt+'편('+md(x.day)+')').join(' · ')} — 쿠폰 ${N(L.cnt.W)}장(${WK(L.wAmt)})의 수익 인식이 보류되어 있습니다.`,b:'자료 확인'});
  const hs=D.holds.filter(h=>!S.rel[h.id]);
  if(hs.length)t.push({lv:'amb',stp:'수신',go:'in',set:'in.tab=data',h:`판매 자료 ${N(L.heldN)}건 보류 중`,p:`${hs.map(h=>AG[h.ag].nm+' '+md(h.day)).join(' · ')} — ${WK(L.heldAmt)}이 장부에 반영되지 않았습니다.`,b:'보류 확인'});
  const rc=U.dsrRcv(),lt=U.dsrLate(),dq=U.dsrDiff();
  if(rc.length){const ng=rc.filter(o=>RV.dsrHard(o).length||RV.dsrSoft(o).length).length;t.push({lv:'amb',stp:'보고',go:'dsr-chk',h:`판매 보고(DSR) ${rc.length}건 검증 대기`,p:`자동 대조 일치 ${rc.length-ng}건 · 확인 필요 ${ng}건 — 승인해야 현금 입금이 장부에 확정됩니다.`,b:'DSR 검증'});}
  if(lt.length)t.push({lv:'red',stp:'보고',go:'dsr-chk',h:`판매 보고(DSR) ${lt.length}건 입금 기한 경과`,p:`${lt.slice(0,4).map(o=>AG[o.ag].nm+' '+md(o.day)).join(' · ')}${lt.length>4?' 외 '+(lt.length-4)+'건':''} — 판매 부서에 제출을 요청합니다.`,b:'제출 요청'});
  if(dq.length)t.push({lv:'amb',stp:'보고',go:'dsr-diff',h:`현금 과부족 ${dq.length}건 미처리`,p:`${dq.map(b=>AG[b.ag].nm+' '+md(b.end)+' '+W(b.diff)).join(' · ')} — 변상 입금을 요청하거나 손익으로 처리합니다.`,b:'과부족 관리'});
  const bm=U.mism();
  if(bm.length){const c={late:0,short:0,over:0};bm.forEach(b=>c[b.st]++);t.push({lv:'red',stp:'정산',go:'settle',h:`정산 불일치 ${bm.length}건`,p:[c.late&&'미입금 '+c.late+'건',c.short&&'부족 입금 '+c.short+'건',c.over&&'초과 입금 '+c.over+'건'].filter(Boolean).join(' · ')+` — 차이 합계 ${WK(bm.reduce((s,b)=>s+Math.abs(b.st==='late'?b.amt:b.diff),0))}.`,b:'입금 대조'});}
  const fs=U.liveFs();let nA=0,nI=0,am=0,nD=0;for(const f of fs){const s=U.fst(f).st;if(s==='new'){if(f.liable==='ADM'){nA++;am+=f.amt+f.fee;}else nI++;}else if(s==='disputed')nD++;}
  if(nA+nI)t.push({lv:'amb',stp:'심사',go:'audit',set:'au.tab=new',h:`심사 적발 ${N(nA+nI)}건 처리 대기`,p:[nA&&`여행사 청구(ADM) 대상 ${N(nA)}건 — 청구 예상액 ${WK(am)}`,nI&&`내부 시정 대상 ${N(nI)}건`].filter(Boolean).join(' · ')+'.',b:'심사 화면'});
  {const a=A.adm;if(a&&a.rjN)t.push({lv:'amb',stp:'심사',go:'audit',set:'au.tab=adm',h:`재판정 후속 조치 ${N(a.rjN)}건 대기`,p:`정정 결재 · 승인 번호 조건 변경으로 판정이 달라진 발행 ADM ${WK(a.rjA)}. 장부에는 발행 금액 그대로 유지되며, 철회 또는 환급을 처리한 날에 환입합니다.`,b:'심사 화면'});}
  {const pa=D.AUTH.filter(a=>a&&a.pend);if(pa.length){const st=RV.authStat(D,S).tot;t.push({lv:'amb',stp:'심사',go:'ru-auth',h:`미등록 승인 번호 ${pa.length}개 — 항공권 ${N(st.pend)}건 판정 대기`,p:'항공권에 기재된 번호의 조건이 등록되지 않아 대조하지 못하고 있습니다. 영업이 양식을 업로드하거나 기안을 결재하면 바로 대조합니다.',b:'번호 확인'});}}
  {const nf=Object.values(S.fix.req).filter(q=>q.st==='sub').length;if(nf)t.push({lv:'amb',stp:'심사',go:'au-fix',h:`정정 요청 ${nf}건 결재 대기`,p:'수신 자료는 유지하고, 결재를 마친 정정만 판정에 반영합니다. 사유와 증빙을 확인해 결재하거나 반려합니다.',b:'정정 결재'});}
  if(nD)t.push({lv:'amb',stp:'심사',go:'audit',set:'au.tab=adm',h:`여행사 소명 ${N(nD)}건 회신 필요`,p:'소명을 인정하면 ADM을 철회하고, 기각하면 확정 후 수금합니다.',b:'소명 확인'});
  const m=D.M0-1;
  if(!RV.isClosed(D,S,m)){const cc=RV.closeCheck(D,S,L,m),okN=cc.filter(x=>x.ok&&!x.warn).length,ng=cc.filter(x=>!x.ok);t.push({lv:'amb',stp:'마감',go:'close',h:`${ymK(m)} 마감 점검 ${cc.length}개 항목 중 ${okN}개 충족`,p:ng.length?'미충족: '+ng.map(x=>x.nm+'('+x.txt+')').join(' · '):'미충족 항목이 없어 마감할 수 있습니다.',b:'월 마감'});}
  t.n=t.length;
  if(L.expSoon>0)t.push({lv:'inf',stp:'알림',go:'unearned',h:`60일 이내 유효기간 만료 예정 미사용 항공권 ${WK(L.expSoon)}`,p:'환불 요청이 없으면 만료일에 만료 항공권 수입으로 전환됩니다.',b:'선수금 현황'});
  return t;};

/* 화면 그리기는 ui_shell.js의 U.render가 담당 */
const PAGES=U.PAGES={};
U.render=()=>{};
U.go=h=>{if(location.hash==='#/'+h)U.render();else location.hash='#/'+h;};

/* 겹침 창 · 알림 · 도움 풍선 */
let lastFocus=null;
U.sheet=html=>{A.sheetG=U.meGen;lastFocus=document.activeElement;$('#sheetC').innerHTML=html;$('#sheet').hidden=false;$('#sheet .x').focus();};
/* v0.20.5(R43-02): 입력 창 때문에 미뤘던 화면 갱신은 창을 닫을 때 다시 그림 */
let STALEV=false;
U.sheetX=()=>{$('#sheet').hidden=true;if(lastFocus&&lastFocus.focus)lastFocus.focus();if(STALEV){STALEV=false;try{U.render();}catch(e){}}};
/* v0.20.1(R39-01): 저장이 끝나기 전의 안내는 저장 확정 뒤에 표시(마지막 안내) */
let tt=0;U.toast=(msg,undo)=>{if(PEND>0){TQ=[msg,undo];return;}toastNow(msg,undo);};
function toastNow(msg,undo){const e=$('#toast');e.innerHTML=`<span>${esc(msg)}</span>`+(undo&&A.undo?'<button type="button" data-act="undo">실행 취소</button>':'');e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,undo?9000:3500);}
const tipE=$('#tip');
U.tipHide=()=>{tipE.hidden=true;};
function tipShow(el,x,y){tipE.textContent=el.dataset.tip;tipE.hidden=false;const r=el.getBoundingClientRect(),w=tipE.offsetWidth,h=tipE.offsetHeight,vw=document.documentElement.clientWidth;
  let lx=(x==null?r.left+r.width/2:x)-w/2,ty=(y==null?r.top:y)-h-12;lx=Math.max(6,Math.min(vw-w-6,lx));if(ty<6)ty=(y==null?r.bottom:y)+14;tipE.style.left=lx+'px';tipE.style.top=ty+'px';}
document.addEventListener('pointermove',e=>{const el=e.target.closest&&e.target.closest('[data-tip]');if(el)tipShow(el,e.clientX,e.clientY);else if(!tipE.hidden)U.tipHide();});
document.addEventListener('focusin',e=>{const el=e.target.closest&&e.target.closest('[data-tip]');if(el)tipShow(el);});
document.addEventListener('focusout',()=>U.tipHide());
document.addEventListener('scroll',()=>U.tipHide(),true);

/* 산출 근거 */
const calcT=(title,rows,note)=>`<h2 id="sheetT">${title}</h2><table class="calc"><tbody>${rows.map(r=>`<tr class="${r[2]||''}"><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</tbody></table>${note?`<p class="sm mut" style="margin-top:12px">${note}</p>`:''}`;
U.WHY={
  un:()=>{const L=A.L,c=L.cons;return calcT('선수금 잔액 — 산출 근거',[['누적 판매액(운임 + 유류할증료 + 부가서비스)',W(c.sold)],['+ 변경 수수료(변경한 구간의 탑승일에 수익 인식)',W(c.cg)],['− 탑승분(수익 전환)',W(-c.flown)],['− 타사 운송분(타사 정산 미지급금 전환)',W(-c.oal)],['− 환불액',W(-c.rf)],['− 유효기간 만료분(수익 전환)',W(-c.exp)],['= 선수금 잔액',W(L.unBal),'sum']],
    `미사용 쿠폰 ${N(L.cnt.O+L.cnt.N+L.cnt.W)}장(사용 전 ${N(L.cnt.O)} · 노쇼 미사용 ${N(L.cnt.N)} · 탑승 확인 대기 ${N(L.cnt.W)})의 금액에 아직 수익으로 인식하지 않은 변경 수수료 ${W(L.cgOpen)}을 더한 값과 일치합니다. 세금 · 공항료는 선수금이 아닌 예수금으로 별도 관리합니다.`);},
  ar:()=>{const L=A.L;let w=0,l=0,d=0;for(const b of L.batches){if(b.st==='wait')w+=b.amt;else if(b.st==='late')l+=b.amt;else if((b.st==='short'||b.st==='over')&&!(b.res&&b.res.why==='pl'))d-=b.diff;}
    return calcT('매출채권 — 산출 근거',[['입금 예정일 미도래 정산분',W(w)],['+ 입금 예정일 경과 미입금액',W(l)],['+ 부족 입금액(초과 입금은 −)',W(d)],['= 매출채권 잔액',W(L.bal[AI[1200]]),'sum']],'판매 금액에서 판매 수수료를 차감한 청구액 기준입니다. 정산처가 입금하면 감소하며, 본사 · 지점의 현금 · 계좌이체 수납분은 판매 보고(DSR)를 승인한 날 감소합니다.');},
  tax:()=>{const L=A.L;return calcT('예수금(세금 · 공항료) — 산출 근거',[['미사용 쿠폰분 세금 · 공항료',W(L.taxOpen)],['+ 탑승 완료분 중 납부일 미도래 금액',W(L.taxFlown-L.taxPaid)],['+ 만료 쿠폰분 잔액',W(L.taxExp)],['= 예수금 잔액',W(-L.bal[AI[2200]]),'sum']],'탑승 월의 다음 달 20일에 공항 · 정부에 납부합니다. 환불 시에는 승객에게 전액 반환합니다. 타사 운항 구간의 세금은 탑승일에 타사 정산 미지급금으로 전환합니다.');},
  adm:()=>{const a=A.adm;return calcT('ADM 미수금 — 산출 근거',[['발행 후 수금 대기 금액',W(a.amt.issued)],['+ 소명 접수 금액',W(a.amt.disputed)],['+ 확정 금액',W(a.amt.upheld)],['= ADM 미수금',W(a.ar),'sum']],'ADM은 발행일에 수익(ADM 수입)으로 인식하고, 철회하면 철회일에 환입합니다. 금액은 차액에 행정 수수료를 더한 값입니다.');}};

/* 동작 */
const ACT=U.ACT={
  term:d=>U.sheet(`<h2 id="sheetT">${esc(d.k)}</h2><p>${GL[d.k]||''}</p><p class="sm mut">전체 용어 설명은 도움말에서 확인할 수 있습니다.</p>`),
  why:d=>U.sheet(U.WHY[d.k]()),
  sheetX:()=>U.sheetX(),
  undo:()=>{if(!A.undo)return;const me=A.S.me,cf=A.S.cfg;A.S=JSON.parse(A.undo);A.S.me=me;A.S.cfg=cf;seen(A.S);A.undo=null;   /* v0.20.5(R43-04): 실행 취소로 되돌린 항목은 원래 있던 항목 — 발생 표지를 새로 붙이지 않음 */
    A.dsrEdit=null;recalc();saveS();U.render();U.toast('직전 처리를 취소했습니다.');},
  reset:()=>{if(U.tourStop)U.tourStop();if(!$('#sheet').hidden)U.sheetX();   /* v0.11.9(23차 R23-02) */
    /* v0.20.3(R41-03): 초기 상태를 먼저 저장하고, 저장이 확정된 뒤에만 초기화 표지 · 보관분 · 첨부 삭제 · 화면 이동 · 완료 안내.
       저장에 실패하면 지금 저장본으로 되돌리고 실패만 알림(첨부 · 표지 그대로). 초기화는 합치지 않고 덮어씀(v0.19.0) */
    A.S=RV.newState();BASE=null;A.undo=null;U.syncUsers();recalc();
    saveS({reset:1,after:ok=>{if(!ok)return;
      try{localStorage.setItem('sdr-reset',Date.now().toString(36));}catch(e){}if(U.dsrClear)U.dsrClear();U.meGen++;
      A.dsrEdit=null;A.feed=null;A.fdSrc=null;A.fdMap=null;A.bsp=null;A.bsErr='';A.anUp=null;A.anErr='';A.attTmp={};
      try{localStorage.removeItem('sdr-intro');}catch(e){}U.go('dash');const T0=RT;
      /* v0.20.4(R42-05): 첨부 정리 결과를 확인한 뒤 안내 — 정리가 중단되면 자료는 초기화됐고 첨부 정리는 실패했다고 따로 알림 */
      const fin=c=>toastNow(c===false?'자료는 초기 상태로 복원했지만 첨부 정리는 완료하지 못했습니다. 다시 초기화하면 첨부를 정리합니다.':'데모를 초기 상태로 복원했습니다.');
      if(U.att)Promise.resolve(U.att.clear(T0)).then(fin,()=>fin(false));else fin(true);}});},   /* v0.20.5(R43-03): 초기화 저장이 확정된 시각(T0) 이전 첨부만 지움 */
  set:d=>{const [a,b]=d.k.split('.');let v=d.v;if(/^-?\d+$/.test(v))v=+v;if(b)P[a][b]=v;else P[a]=v;if(a==='au'&&b!=='n')P.au.n=30;if(a!=='gn')P.gn=60;U.render();},
  go:d=>{if(d.set){const [k,v]=d.set.split('=');const [a,b]=k.split('.');P[a][b]=v;}U.go(d.to);},
  introX:()=>{try{localStorage.setItem('sdr-intro','1');}catch(e){}U.render();}};
/* 처리 권한: 동작 → 업무 영역. 해당 영역의 「처리」 권한이 없으면 실행하지 않음 */
const WR=U.WR={lift:'in',rel:'in',adm:'audit',admAll:'audit',match:d=>String(d.id).indexOf('CASH:')===0?'dsr':'settle',close:'acct',reopen:'acct',dsrAsk:'dsr',dsrAskAll:'dsr',dsrOkAll:'dsr',dsrSim:'dsr'};
U.needOf=(act,d)=>{const w=WR[act];return typeof w==='function'?w(d||{}):w;};
U.allow=(act,d)=>{const m=U.needOf(act,d);return !m||(U.me().unit==null&&U.lv(m)>=2);};
/* 처리 전에 다른 탭의 저장분을 먼저 불러옴 — 오래된 화면 상태로 덮어쓰지 않게(v0.11.1) */
const syncNote=()=>U.toast('다른 탭에서 저장한 내용을 불러왔습니다.');
/* v0.11.11(24차 R24-01): 사용자가 바뀐 뒤 이전 사용자의 화면 · 입력 창에서 누른 처리는 실행하지 않음 */
const stale=el=>{const s=el&&el.closest&&el.closest('#sheet');return s?A.sheetG!==U.meGen:A.viewG!==U.meGen;};
const blockStale=(e,el)=>{e.preventDefault();e.stopImmediatePropagation();const s=el&&el.closest&&el.closest('#sheet');if(s&&!$('#sheet').hidden)U.sheetX();U.render();U.toast('사용자가 바뀌어 이전 화면의 처리를 실행하지 않았습니다. 바뀐 사용자로 다시 처리하십시오.');};
/* v0.20.2(R40-02): 이 탭 저장이 끝나기 전(다른 탭 저장분을 아직 합치지 않은 화면)에는 처리 단추 · 제출을 실행하지 않음 — 저장이 끝나면 최신 상태로 다시 그림 */
U.VIEWACT=new Set(['set','go','sheetX','term','why','introX','popMain','popBack','popOpen','lang','print','calPrint','calGo','gridCsv','repCsv','glCsv','sampleCsv','masterDl','attView','dsrView','hvPlay','txClear','ccPick','tip']);
U.pendNote=()=>{toastNow('저장 중입니다. 잠시 뒤 최신 화면에서 다시 처리하십시오.');SAVEP.then(()=>{if(A.D&&!PEND){U.sync();U.render();}});};   /* 비동기 처리(첨부 확인 뒤 등)도 씀(R41-02) */
const pendBlock=e=>{e.preventDefault();e.stopImmediatePropagation();U.pendNote();};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;if(PEND>0&&!U.VIEWACT.has(b.dataset.act)){pendBlock(e);return;}if(U.sync())syncNote();if(stale(b))blockStale(e,b);},true);
document.addEventListener('submit',e=>{if(PEND>0&&e.target&&e.target.id!=='findF'){pendBlock(e);return;}if(U.sync())syncNote();if(stale(e.target))blockStale(e,e.target);},true);
document.addEventListener('change',e=>{const t=e.target;if(!t||!(t.type==='file'||(t.closest&&t.closest('select[data-perm]'))))return;if(PEND>0){try{if(t.type==='file')t.value='';}catch(x){}pendBlock(e);return;}if(U.sync())syncNote();},true);
/* 다른 탭이 저장하면 불러와 화면을 다시 그림. 이 화면에 입력 중인 값이 있으면 지우지 않도록 다시 그리지 않고 알림만(처리 단추를 누를 때 최신 상태로 처리) */
const typing=()=>{const f=document.activeElement;if(f&&f.closest&&f.closest('#pg,#sheet')&&/^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName))return true;
  return [...document.querySelectorAll('#pg input,#pg textarea,#pg select')].some(e=>e.type==='checkbox'||e.type==='radio'?e.checked!==e.defaultChecked:e.tagName==='SELECT'?[...e.options].some(o=>o.selected!==o.defaultSelected):e.type==='file'?!!(e.files&&e.files.length):e.value!==e.defaultValue);};
/* 다른 탭의 데모 초기화 — 보관분 무효(v0.11.3). v0.11.8(GPT 22차 R22-01): 초기화 전 양식 · 대기 중 첨부도 무효 — 세대 값(U.meGen)을 올리고,
   열린 양식(시트)을 닫고 양식별 첨부 목록을 비움. 사용자가 같아도 적용 */
/* v0.11.9(23차 R23-01): 초기화는 표지(sdr-reset) → 상태 저장 순으로 두 번 알려 옴. 초기화 알림을 3초 동안 기억해 뒤이은 '불러왔습니다' 알림이 덮지 않게 함 */
let RST=null;
window.addEventListener('storage',e=>{if(e.key==='sdr-reset'&&A.D){if(U.dsrClear)U.dsrClear();U.meGen++;A.attTmp={};
  const op=!$('#sheet').hidden;if(op)U.sheetX();RST={t:Date.now(),m:op?'다른 탭에서 데모를 초기화해 열려 있던 입력 창을 닫았습니다.':'다른 탭에서 데모를 초기화했습니다.'};U.toast(RST.m);U.render();return;}
  if(e.key!==KEY||!A.D)return;const g0=U.meGen;if(U.sync()){const rs=RST&&Date.now()-RST.t<3000?RST.m:'',uc=U.meGen!==g0,op=uc&&!$('#sheet').hidden;if(op)U.sheetX();   /* R24-01: 다른 탭에서 사용자를 바꾸면 이전 사용자의 화면 · 입력 창을 남기지 않음 */
  const keepV=!rs&&!uc&&(!$('#sheet').hidden||typing());if(!keepV)U.render();else STALEV=true;if(U.tourBar)U.tourBar();U.toast(rs||(uc?(op?'다른 탭에서 사용자를 바꿔 열려 있던 입력 창을 닫고 화면을 다시 표시했습니다.':'다른 탭에서 사용자를 바꿔 화면을 다시 표시했습니다.'):keepV?'다른 탭에서 저장한 내용을 불러왔습니다. 입력 중인 화면은 그대로 두었습니다.':'다른 탭에서 저장한 내용을 불러왔습니다.'));}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b){const f=ACT[b.dataset.act];if(f){e.preventDefault();if(!U.allow(b.dataset.act,b.dataset)){U.toast('처리 권한이 없습니다. 조회만 가능합니다.');return;}f(b.dataset,b);}return;}
  const r=e.target.closest('tr[data-go]');if(r&&!e.target.closest('a,button')){U.go(r.dataset.go);return;}
  if(e.target.id==='sheet')U.sheetX();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheet').hidden)U.sheetX();if(e.key==='Enter'){const r=e.target.closest&&e.target.closest('tr[data-go]');if(r)U.go(r.dataset.go);}});
document.addEventListener('change',e=>{const s=e.target.closest&&e.target.closest('[data-set]');if(!s)return;const [a,b]=s.dataset.set.split('.');let v=s.value;if(/^-?\d+$/.test(v))v=+v;P[a][b]=v;P.gn=60;if(a==='tx'){P.tx.n=40;if(b==='cont')P.tx.rt='';}U.render();});
$('#findF').addEventListener('submit',e=>{e.preventDefault();P.tx={q:$('#findQ').value.trim(),t:'',cont:'',rt:'',sm:'',st:'',per:'',n:40};U.go('tx');});
window.addEventListener('hashchange',()=>{U.render();window.scrollTo(0,0);$('#pg').focus({preventScroll:true});});

U.boot=()=>{$('#asof').textContent=ASOF+' ('+DW[dowOf(RV.dnum(ASOF))]+')';
  setTimeout(()=>{A.D=RV.gen(ASOF);const go=()=>{A.S=loadS();U.syncUsers();RV.ccSync(A.S,A.D.M0);RV.authSync(A.D,A.S);if(RV.admNorm(A.D,A.S))saveS();A.fs=RV.admAll(A.D,A.S);{const D=A.D,o=new Int32Array(D.n);for(let i=0;i<D.n;i++)o[i]=i;A.ord=o.sort((x,y)=>D.iss[y]-D.iss[x]||y-x);}
    recalc();P.flowM=A.D.M0;P.cl.m=A.D.M0-1;P.rp.m=A.D.M0-1;P.rp.day=A.D.T-1;P.dash.m=A.D.M0-1;P.rp2.fday=A.D.T-1;U.render();if(U.tourBoot)U.tourBoot();};
    /* v0.20.2(R40-01): 닫힌 탭이 남긴 저장이 있으면 화면을 만들기 전에 잠금 안에서 저장본에 먼저 합침(그 뒤에 읽고 시연 복원 등 이 탭 처리) */
    if(!window.RVPOP.on&&hasPend()&&navigator.locks&&navigator.locks.request)navigator.locks.request(LOCKN,()=>absorbStored()).then(go,go);else go();},30);};
})();
