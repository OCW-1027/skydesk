/* SkyDesk Revenue — 화면 공통: 상태 · 사용자 · 도우미 · 그래프 (v0.4) */
(function(){
'use strict';
const RV=window.RV,{ROUTES,AG,ENT,AP,dstr,ymOf,ymFirst,ymLast,dowOf,AI}=RV;
const U=window.UI={};
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const N=v=>(Math.round(v)+0).toLocaleString('ko-KR').replace('-','−');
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
  'ACM':'항공사가 여행사에 환급할 금액을 확정하는 문서(Agency Credit Memo)입니다. 여행사가 초과 정산한 금액이나 수금한 ADM의 철회분을 환급할 때 발행하며, BSP의 다음 정산에서 차감됩니다.',
  '지불 거절':'카드 회원이 거래를 부인해 카드사가 가맹점(항공사)에 지급한 대금을 회수하는 것(차지백)입니다. 기한 안에 소명 자료를 제출하면 다시 입금받을 수 있고, 수용되지 않으면 손실로 확정합니다.',
  '무효':'발권 당일에 발권을 취소해 항공권을 무효로 처리하는 것(VOID)입니다. 판매로 보지 않으므로 대금과 수익이 발생하지 않으며, 무효 기록만 보관합니다.',
  '교환 발권':'이미 발행한 항공권을 탑승일 변경 등으로 새 항공권 번호로 다시 발행하는 것입니다. 원 항공권의 운임을 승계하며, 원 항공권 번호가 함께 기록됩니다.',
  '운임 차액':'탑승일을 운임이 더 높은 시기로 변경할 때 새 운임과 원래 운임의 차이만큼 추가로 징수하는 금액입니다. 변경 수수료와는 별개이며, 변경된 구간의 탑승일에 여객 수입으로 인식합니다.',
  '운임 배분':'여러 항공사가 연결 운송하는 항공권의 운임을 구간별로 배분하는 업무입니다. 항공사끼리 맺은 특별 배분 협정(SPA)이 있으면 그 요율을, 없으면 다자간 배분 협정(MPA)의 구간 배분 계수로 통과 운임을 나눕니다.',
  'MPA · SPA':'MPA는 여러 항공사가 함께 따르는 다자간 배분 협정으로, 통과 운임을 구간 배분 계수(PF) 비례로 나눕니다. SPA는 두 항공사가 따로 맺은 특별 배분 협정으로, 구간별 정액이나 정률을 정하며 MPA보다 먼저 적용합니다.',
  'AWB':'화물 운송장(Air Waybill)입니다. 화물 한 건의 구간 · 중량 · 요율 · 운임을 기재한 문서로, 여객의 항공권에 해당합니다.',
  'CASS':'항공사와 화물 대리점 사이의 화물 운임을 일괄 정산하는 제도(Cargo Accounts Settlement System)입니다. 여객의 BSP에 해당합니다.',
  'CCA':'화물 운임 정정 통지(Cargo Charges Correction Advice)입니다. 재계량 등으로 운송장의 운임이 달라지면 차액을 대리점에 정정 청구하는 문서입니다.',
  '마일리지 이연수익':'회원이 적립한 마일리지만큼 향후 보너스 항공권을 제공할 의무를 부채로 계상한 금액입니다. 탑승일에 여객 수입에서 차감하고, 보너스 항공권 탑승 시 수익으로 전환합니다.',
  '상품권 선수금':'판매한 상품권 가운데 아직 사용되지 않은 잔액입니다. 고객이 항공권을 구매할 때까지 부채로 유지합니다.',
  '만료 수입 추정':'노쇼 뒤 환불되지 않고 유효기간이 끝날 것으로 예상되는 항공권 금액을 만료일 전에 미리 수익으로 인식하는 회계 추정입니다. 과거 만료율을 근거로 하며, 추정이므로 매월 다시 계산합니다.',
  '입금 대조':'청구한 금액과 실제 입금된 금액을 건별로 대조하는 업무입니다(실무에서는 「정산 대사」라고도 합니다).',
  '노쇼':'예약 후 탑승하지 않은 경우입니다. 해당 금액은 환불하거나 유효기간이 만료될 때까지 선수금으로 유지합니다.',
  '승인 번호':'단체 · 프로모션 · 상용 계약 · 임직원 우대 등 공시 운임보다 낮은 운임이나 무상으로 발권할 수 있도록 영업이 발행하는 번호입니다(AUTH 코드). 발권할 때 항공권에 기재하며, 등급 · 지역 · 노선 · 판매처 · 탑승 기간 · 승인 운임 · 발권 한도 조건이 적용됩니다.',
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
  return `<div class="tw"><table class="${o.cls||'rsp'}${cols.length>=10&&!o.cls?' wide':''}"><thead><tr>${cols.map(c=>`<th${c.w?` style="width:${c.w}"`:''} class="${c.cls||''}">${c.h}</th>`).join('')}</tr></thead><tbody>${
    rows.length?rows.map(r=>`<tr class="${r.go?'go ':''}${r.cls||''}"${r.go?` data-go="${r.go}" tabindex="0"`:''}>${(r.c||r).map((c,j)=>td(c,j)).join('')}</tr>`).join(''):`<tr><td colspan="${cols.length}" class="c mut full" style="padding:22px;text-align:center!important">${o.empty||'해당 자료가 없습니다.'}</td></tr>`}</tbody>${
    o.foot?`<tfoot><tr>${o.foot.map((c,j)=>td(c,j)).join('')}</tr></tfoot>`:''}</table></div>`;};
U.segSel=(key,opts,cur)=>`<div class="seg-sel" role="group">${opts.map(o=>`<button type="button" data-act="set" data-k="${key}" data-v="${o[0]}" class="${String(o[0])===String(cur)?'on':''}" aria-pressed="${String(o[0])===String(cur)}">${o[1]}${o[2]!=null?`<b>${o[2]}</b>`:''}</button>`).join('')}</div>`;
U.sel=(key,opts,cur,lab)=>`<select data-set="${key}" aria-label="${lab||''}">${opts.map(o=>`<option value="${o[0]}"${String(o[0])===String(cur)?' selected':''}>${esc(o[1])}</option>`).join('')}</select>`;
/* 금액 구성 띠: segs = [{nm, v, c}] */
U.band=(segs,o)=>{o=o||{};const tot=segs.reduce((s,x)=>s+Math.max(0,x.v),0)||1,f=o.fmt||WK;
  return `<div class="band ${o.cls||''}" role="img" aria-label="${esc(segs.map(x=>x.nm+' '+W(x.v)).join(', '))}">${segs.filter(x=>x.v>0).map(x=>`<span class="seg ${x.c||''}${x.v/tot>(o.min||.13)?'':' nl'}" style="flex:${Math.max(.002,x.v/tot)} 1 0" data-tip="${esc(x.nm)} ${W(x.v)} (${pc(x.v,tot)})">${x.v/tot>(o.min||.13)?`<b>${x.nm}</b><i>${f(x.v)}</i>`:''}</span>`).join('')}</div>`+
    (o.key===false?'':`<ul class="bandk">${segs.map(x=>`<li><span class="chip ${x.c||''}"${x.c?'':' style="border:1.5px solid #c3cdd9"'}></span>${x.nm} <b>${f(x.v)}</b><em>${pc(x.v,tot)}</em></li>`).join('')}</ul>`);};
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
/* v0.20.9(R47-06): 화면이 알고 있는 저장 세대 — n 있는 값은 그 n. n 없는 값(이전 판 탭이 쓴 사본)을 받아들였을 때는 0으로 내리지 않고 「이미 알던 세대와 그 값의 세대 표시(S._g) 중 큰 것」을 유지 → 그 뒤 더 오래된 사본을 받아들이지 않음 */
const gen=(o,cur)=>o.n!=null?o.n:Math.max(cur||0,(o.S&&typeof o.S._g==='number')?o.S._g:0);
let REV=null,RG,NGEN=0,RTM=0,LEG=[];   /* REV 저장본 표지 · RG 이 탭이 읽은 확정본의 초기화 세대(읽기 전 undefined) · NGEN 저장 세대 · RTM 초기화 확정 시각 · LEG 이미 넘어선 이전 판 값(v0.20.7) */
const parseS=o=>{const S=Object.assign(RV.newState(),o.S),c0=RV.newCfg();S.cfg=Object.assign(c0,S.cfg||{});S.cfg.menu=Object.assign(RV.newCfg().menu,S.cfg.menu||{});return S;};
/* 처음 읽기(부팅) · 보기 전용 창의 다시 읽기 — 부팅 때 읽어 둔 확정 기록(BOOTREC)이 있으면 그것을 기준으로(pick) */
let BOOTREC,BOOTF=0,FREV=null,FAD=null,FO=null,OLDB=null,OLDP=null,BOOTERR=0;const OLDN=new Set(),MIGREV=new Set();   /* v0.20.18: OLDN 실제로 안내한 이전 판 사본(rev) · v0.20.19: OLDB 부팅 뒤 안내할 사본(rev) · OLDP 안내를 기다리는 사본(rev — 저장 결과 안내와 함께 · 따로 표시한 뒤 OLDN) · BOOTERR 확정 기록을 읽지 못한 채 시작(처리 막음) · MIGREV 확정 기록이 없음을 확인한 사본(이관) */
const OLDMSG='이전 버전 Liberaura Revenue 탭에서 저장한 내용은 이 버전과 함께 사용할 수 없어 반영하지 않았습니다. 이전 버전 탭은 새로 고쳐 이 버전으로 열고, 그 탭에서 입력한 내용은 다시 입력해 주십시오.';
/* v0.20.19(R57-05): 안내는 저장 결과 안내(단일 대기 TQ)와 따로 둠 — 저장 중이면 저장이 끝난 뒤 그 결과 안내와 함께(실행 취소 단추 유지), 실제로 표시한 뒤에만 「안내함」으로 기록 */
function oldTab(o){if(!o||!o.rev||OLDN.has(o.rev))return;OLDP=o.rev;if(PEND===0)setTimeout(noteShow,0);}
/* v0.20.21(R59-03 · 04): 닫힌 탭의 이전 사용자 처리를 버렸다는 안내(RJP)도 이전 판 안내처럼 따로 기다렸다가 저장 결과 안내 아래에 함께 — 완료 안내 · 실행 취소 단추를 바꿔 끼우지 않음. 결과 안내가 없으면(부팅 복구 등) 따로 한 번 */
let RJP=0;const RJMSG='닫힌 탭에 남아 있던 이전 사용자의 처리는 다른 탭에서 사용자를 변경해 저장하지 않았습니다.';
function noteShow(){if((!OLDP&&!RJP)||PEND>0||!document.getElementById('toast'))return;toastNow(RJP?RJMSG:OLDMSG);}
   /* BOOTF 부팅 때 이전 판 사본의 변경분을 확정해야 함 · FREV 이 탭이 이미 처리한 이전 판 사본의 rev
      FAD.g 그 사본의 세대 표시(S._g) · FO 화면은 바꾸지 않고 저장 단계에 맡긴 이전 판 사본(v0.20.12 — 떠날 때 남은 저장에 함께 적음) */
function loadS(){let o=null,r=null,g=BOOTREC;BOOTREC=undefined;
  /* v0.20.19(R57-01 · 03): 확정 기록을 읽지 못함(false) · IndexedDB를 쓴 적이 있는 프로필에서 열지 못함(undefined) — 「확정 기록 없음(null)」과 구분.
     그때 사본이 n 없는 값(이전 판 탭이 쓴 값)이면 이관으로 받아들이지 않고 빈 상태로 시작해 처리를 막은 채 다시 읽음(BOOTERR 1).
     v0.20.21(R59-01 · 13): n 있는 사본(이 판의 값)도 확정 기록보다 뒤처졌을 수 있음(사본 쓰기만 실패한 경우) — 그 값을 「확인 중」으로 표시하되 처리 · 시연은 막고 다시 읽음(BOOTERR 2). 일반 탭 · 보기 전용 창 공통 */
  {const lo=lsAny(),un=unread(g,lo);if(un&&(!lo||lo.n==null)){BOOTERR=1;REV=null;RG=null;RTM=0;NGEN=0;const S=RV.newState();BASE=JSON.stringify(S);return S;}
  BOOTERR=un&&IDBOK()?2:0;}
  try{r=pick(lsAny(),g&&typeof g==='object'?g:null);o=r.o;if(r.oldc){const lo=lsAny();if(lo&&lo.rev&&!OLDN.has(lo.rev))OLDB=lo.rev;}}catch(e){}
  /* v0.20.10(R48-01 · 06): 확정 기록에서 이어 쓴 이전 판 사본으로 시작할 때 — 화면은 그 값, 기준(BASE · REV · 초기화 세대 · 저장 세대)은 확정 기록. 부팅 직후 그 변경분을 확정(BOOTF) */
  if(o&&r.foreign&&r.rec){const R=r.rec;REV=R.rev||null;RG=R.rg||null;RTM=R.rt||0;NGEN=R.n||0;LEG=Array.isArray(R.leg)?R.leg:[];BASE=JSON.stringify(parseS(R));FREV=o.rev;BOOTF=1;const S=parseS(o);FAD={rev:o.rev,js:JSON.stringify(S),g:sG(o)};seen(S);return S;}
  if(o){REV=o.rev||null;RG=o.rg||null;RTM=o.rt||0;NGEN=gen(o,0);LEG=Array.isArray(o.leg)?o.leg:[];const S=parseS(o);BASE=JSON.stringify(S);seen(S);return S;}
  REV=null;RG=null;RTM=0;NGEN=0;const S=RV.newState();BASE=JSON.stringify(S);return S;}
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
/* v0.20.8(R46-04): 두 탭이 각자 만든 새 건의 일련번호가 겹치면 이 탭 번호를 다른 탭 번호 뒤로 다시 매긴 뒤 합침(RVPOP.reseq) — 별개 새 건은 충돌이 아님 */
function mergeIn(base,ours,th,f0){const b0=base.clk||0,t0=th.clk||0,o0=ours.clk||0;if(o0>b0&&t0>b0)renum(ours,b0,t0-b0);
  const rs=window.RVPOP.reseq(base,ours,th,A.D&&RV.authIds?S=>RV.authIds(A.D,parseS({S})):null,f0||null),r=window.RVPOP.mergeC(base,rs.o,th);r.ren=rs.ren;
  /* v0.20.9(R47-04 · 05): 번호는 달라도 같은 대상의 진행 중 문서가 둘이 되면(다른 탭 상태에는 없던 중복) 나중 저장을 거절 */
  /* v0.20.10(R48-05): 대상 열쇠가 아니라 「그 대상의 진행 중 문서 묶음」으로 비교 — 다른 탭 상태에 이미 중복이 있던 대상에 문서가 하나 더 늘어도 거절 */
  const d0=window.RVPOP.dups(th),d1=window.RVPOP.dups(r.m);r.dup=r.cf.length?[]:[...d1.keys()].filter(k=>{const a=d0.get(k);return [...d1.get(k)].some(id=>!a||!a.has(id));});return r;}   /* {m 합친 결과, cf 같은 기록 충돌 경로, ren 다시 매긴 번호, dup 새로 생긴 업무 중복} */
/* v0.20.2(R40-01): 창을 닫을 때 저장이 남아 있으면 공유 저장본에는 쓰지 않고(잠금 없이 쓰지 않음) 이 탭의 「남은 저장」만 따로 적어 둠 —
   다른 탭(또는 다음에 열 때)이 잠금 안에서 저장본과 합침 */
/* v0.20.3(R41-01): 남은 저장은 저장본 쓰기가 성공한 뒤에만 지움(absorb는 합칠 것만 돌려줌 · 지우지 않음).
   다시 시도할 때 두 번 합치지 않도록 저장본 묶음에 처리한 남은 저장 표지(pd, 최근 50건)를 함께 적음 */
const pendKeys=()=>{const ks=[];try{for(let k=0;k<localStorage.length;k++){const x=localStorage.key(k);if(x&&x.indexOf(PK)===0)ks.push(x);}}catch(e){}return ks;};
/* v0.20.7: 남은 저장마다 판정을 한 번만 — 처리 표지(pd)에 적은 뒤 ① 초기화 전 것이면 버림(R44-04) ② 그사이 다른 탭이 같은 기록을 바꿨으면 버림(R45-03 —
   남긴 탭은 완료 안내를 받은 적이 없는 처리) ③ 아니면 합침. 그 탭의 마지막 저장이 이미 확정됐으면(저장 번호 sid) 건너뜀(R44-01) */
function absorb(st){const done=[];let n=0,ch=0,rj=0;try{const pd=Array.isArray(st.pd)?st.pd:(st.pd=[]);
  for(const k of pendKeys()){let j=null;try{j=JSON.parse(localStorage.getItem(k)||'null');}catch(e){}done.push(k);
    if(!j||j.asof!==ASOF||!j.S||j.base==null)continue;const id=j.id||(k+':'+(j.t||0));if(pd.indexOf(id)>=0)continue;
    if(j.sid&&Array.isArray(st.sd)&&st.sd.indexOf(j.sid)>=0)continue;
    pd.push(id);ch++;
    if((j.rg||null)!==(st.rg||null))continue;
    /* v0.20.20(R58-01): 남긴 탭의 사용자(기준의 사용자)와 지금 확정 상태의 사용자가 다르고, 남긴 처리가 사용자 전환이 아니면 버림 — 다른 탭에서 사용자를 바꾼 뒤의 이전 사용자 처리 */
    {let jb=null;try{jb=JSON.parse(j.base);}catch(e){}if(jb&&(jb.me||null)!==(st.S.me||null)&&(j.S.me||null)===(jb.me||null)){rj++;continue;}}
    /* v0.20.11(R49-01): 이전 판 사본을 받아들인 화면에서 남긴 저장(fr · fb) — 그 사본이 이미 확정 기록에 들어갔으면(넘어선 목록 leg) 사본을 출발점으로 삼아 이 탭의 변경분만 합침.
       아직 안 들어갔으면 이전처럼 기준에서 합치고(사본 내용도 함께 확정) 넘어선 목록에 적음 */
    const lg=Array.isArray(st.leg)?st.leg:null,G=st.g||null;
    /* v0.20.12(R50-01): 화면은 바꾸지 않고 저장 단계에 맡긴 이전 판 사본(fo) — 지금 확정 기록에서 이어 쓴 값(세대 표시 ≥ 확정 세대 · 목록에 없음)이면 확정 기록을 출발점으로 합침(일반 저장의 사본 판정과 같은 조건) */
    if(j.fo&&lg&&G&&G.S){const F=j.fo;if(F&&F.S&&F.asof===ASOF&&F.rev&&F.n==null&&lg.indexOf(F.rev)<0&&sG(F)!=null&&sG(F)>=(G.n||0)){
      /* v0.20.13(R51-01): 합칠 상태(st.S)가 이미 그 사본을 이어받았으면(이전 판 탭이 그 뒤 이어 쓴 최신 사본을 골랐음 — 그 사본이 남긴 처리 기록이 모두 있음) 다시 합치지 않음 · 목록에만 적음.
         이전: 따로 합쳐, 최신 사본에서 취소한 판매가 새 번호로 되살아나거나 같은 판매가 두 번 남았음 */
      /* v0.20.14(R52-01): 이어받음은 잠금 안에서 고른 이전 판 사본(st.fc) 자체와 비교 — 그 사본에 앞 사본 뒤의 처리 기록이 더 있을 때만(logsAfter). 기록이 같으면 순서를 알 수 없어 합침(양쪽 변경 보존) —
         같은 계보의 두 사본이므로 양쪽에 같은 내용으로 있는 기록은 같은 문서(F0 = 앞 사본) */
      if(st.fc&&window.RVPOP.logsAfter(G.S,F.S,st.fc)){lg.push(F.rev);}
      /* v0.20.15(R53-02): 같은 문서로 볼 기준(F0)은 잠금 안에서 고른 이전 판 사본(같은 계보가 합칠 상태에 들어 있을 때)만 — 없으면 F0 없음(다른 탭이 따로 등록한 같은 내용의 기록은 별개 문서 · 다음 번호로) */
      /* v0.20.16(R54-01 · 02): 같은 문서 기준 = 이 쪽(앞 사본 F)이 받은 이전 판 사본 자신 — 단, 그 사본이 남긴 처리 기록이 합칠 상태에도 모두 있을 때만(같은 처리에서 나온 기록임이 확인됨).
         처리 기록이 다르면(따로 등록 — 발생 표지가 다른 기록) 번호 · 내용이 같아도 별개 문서 */
      else{const r4=mergeIn(clone(G.S),clone(F.S),st.S,sameSrc(G.S,F.S,st.S));if(!r4.cf.length&&!r4.dup.length){st.S=r4.m;lg.push(F.rev);st.rev='pend';n++;}}}}
    /* R50-02: 사본 표지가 있어도 목록 보존 범위 밖(확인할 수 없음)이면 이미 반영된 것으로 봄 */
    const fold=!!(j.fr&&lg&&lg.indexOf(j.fr)<0&&G&&j.fg!=null&&j.fg<(G.n||0)&&(lg.length>=LEGMAX||j.fg<gLgd(G)));
    /* R51-01: 화면이 받아들인 사본(fr · fb)도 — 합칠 상태가 그 사본을 이미 이어받았으면 사본을 출발점으로(이 탭의 변경분만) */
    /* v0.20.15(R53-01): 고른 이전 판 사본(fc)뿐 아니라 잠금 안에서 읽은 확정 기록(G)도 — 다른 탭이 이어 쓴 사본(취소 등)을 먼저 확정했으면 그 기록에 앞 사본 뒤의 처리 기록이 더 있음 */
    const fcont=!!(j.fr&&j.fb&&lg&&lg.indexOf(j.fr)<0&&!fold&&((st.fc&&window.RVPOP.logsAfter(JSON.parse(j.base),JSON.parse(j.fb),st.fc))||(G&&G.S&&window.RVPOP.logsAfter(JSON.parse(j.base),JSON.parse(j.fb),G.S))));
    const fa=!!(j.fr&&j.fb&&lg&&(lg.indexOf(j.fr)>=0||fold||fcont)),f0=j.fb?JSON.parse(j.fb):null;
    const r3=mergeIn(JSON.parse(fa?j.fb:j.base),j.S,st.S,j.fb?sameSrc(JSON.parse(j.base),JSON.parse(j.fb),st.S):null);   /* R53-02: 같은 문서 기준은 고른 이전 판 사본만(f0는 출발점 판정에만) */if(r3.cf.length||r3.dup.length)continue;
    st.S=r3.m;st.rev='pend';n++;if(j.fr&&lg&&!fold&&lg.indexOf(j.fr)<0)lg.push(j.fr);}
  trimPd(pd);}catch(e){}return {done,n,ch,rj};}
/* v0.20.4(R42-02): 처리 표지는 최근 50건으로 자르되, 열쇠가 아직 남아 있는 남은 저장의 표지는 지우기가 확인될 때까지 자르지 않음 */
function trimPd(pd){if(pd.length<=50)return;const live=new Set();for(const k of pendKeys()){try{const j=JSON.parse(localStorage.getItem(k)||'null');if(j)live.add(j.id||(k+':'+(j.t||0)));}catch(e){}}
  let extra=pd.length-50;for(let i=0;i<pd.length&&extra>0;){if(live.has(pd[i])){i++;continue;}pd.splice(i,1);extra--;}}
const dropKeys=ks=>{for(const k of ks){try{localStorage.removeItem(k);}catch(e){}}};
/* ── v0.20.7 저장 구조(GPT 45차 — 40차 이후 되풀이된 지적의 뿌리를 한 번에 정리) ──
   ① 확정 장소는 하나: IndexedDB 「sdr-state」의 기록(rec2 — 상태 전체). IndexedDB는 탭 사이에서 트랜잭션 순서대로 보이므로,
      탭 공통 잠금 안에서 「기록 읽기 → 합치기 → 기록 쓰기」를 하면 먼저 확정된 저장을 반드시 봄. 쓰기 트랜잭션이 끝나면 확정, 실패하면 아무것도 바뀌지 않음(되돌리기 없음)
   ② localStorage 「sdr-state-v5」는 사본(빠른 화면 갱신 · 다른 탭 알림 · 이전 판 호환). 확정 뒤에 쓰며, 쓰지 못해도 저장 실패가 아님 — 다른 탭에는 BroadcastChannel로 알리고 그 탭은 기록을 직접 읽음.
      사본이 늦게 보이거나 비어 있어도 저장 판단에는 쓰지 않음(R45-01 · 02)
   ③ 사본이 기록보다 새것일 때만 사본을 받아들임(다른 방식으로 저장한 탭 — 이전 판 · 잠금 없는 브라우저): 저장 세대 n이 기록보다 크거나, n이 없는 이전 판 값인데 이미 넘어선 목록(leg)에 없을 때
   ④ IndexedDB를 열 수 없는 브라우저 · 잠금(Web Locks)이 없는 브라우저는 localStorage가 확정 장소(이전 방식)
   ⑤ 같은 기록(기록 묶음 REC의 같은 열쇠)을 다른 탭이 그사이 다르게 바꿨으면 이 탭의 처리를 거절하고 최신 화면을 보여 줌(이전: 이 탭이 이김).
      오래된 화면에서 누른 처리가 다른 탭의 처리(예: ADM 철회)를 뒤집지 못함 — 일반 저장 · 닫힌 탭의 남은 저장 모두 같은 규칙(R43-02 · R44-03 · R45-03)
   ⑥ 초기화 세대 rg · 초기화 확정 시각 rt를 기록에 둠. rg가 바뀐 것을 본 탭은 스스로 이전 양식 · 보관분을 무효로 하고 초기화 전 첨부 정리를 이어서 함(R45-06) */
const lsAny=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){return null;}};
const use=o=>o&&o.asof===ASOF&&o.S?o:null;
/* v0.20.8(R46-01): 이 브라우저 프로필이 IndexedDB를 확정 장소로 쓴 적이 있으면(이 탭이 연 적 있음 · 표지 sdr-cp · 사본의 cp 표시) 그 뒤 IndexedDB를 열지 못하는 것은 일시 장애 —
   localStorage로 바꿔 확정하지 않고 저장을 거절함(확정 기록을 못 본 채 사본에 저장하면 그사이 다른 탭의 확정과 갈라져 한쪽이 사라짐) */
const CPK='sdr-cp';let IDBM=false;
const idbSeen=()=>{if(IDBM)return;IDBM=true;try{if(localStorage.getItem(CPK)!=='idb')localStorage.setItem(CPK,'idb');}catch(e){}};
const idbMode=lo=>{if(IDBM||(lo&&lo.cp===1))return true;try{return localStorage.getItem(CPK)==='idb';}catch(e){return false;}};
const SDB=(()=>{let p=null;const RK='rec2';   /* 이전 판(v0.20.5 상태 전체 · v0.20.6 확정 표지)이 쓰던 열쇠 'sdr-state-v5'는 읽지 않음(R45-05) */
  /* v0.20.19(R57-03): 보기 전용 창도 이 프로필이 IndexedDB를 쓰고 있으면 확정 기록을 읽기만 함 — 저장소가 없으면 만들지 않음(열기를 중단) · 쓰기는 하지 않음(저장 함수를 부르지 않음) */
  const open=()=>p||(p=new Promise(res=>{try{const pop=window.RVPOP.on;if(!window.indexedDB||(pop&&!idbMode(null))||!(navigator.locks&&navigator.locks.request))return res(null);const r=indexedDB.open('sdr-state',1);
    r.onupgradeneeded=()=>{if(pop){try{r.transaction.abort();}catch(e){}return;}try{r.result.createObjectStore('kv');}catch(e){}};
    r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{try{d.close();}catch(e){}p=null;};res(d);};r.onerror=e=>{try{e.preventDefault();}catch(x){}res(null);};r.onblocked=()=>res(null);}catch(e){res(null);}}).then(d=>{if(!d)p=null;return d;}));
  /* undefined: IndexedDB를 쓸 수 없음 · false: 트랜잭션 오류 · {v}: 완료 */
  const run=(mode,fn)=>open().then(d=>{if(!d)return undefined;idbSeen();return new Promise(res=>{try{const t=d.transaction('kv',mode),q=fn(t.objectStore('kv'));
    t.oncomplete=()=>res({v:q&&q.result});t.onerror=t.onabort=()=>res(false);}catch(e){res(false);}});});
  const get=async()=>{const r=await run('readonly',st=>st.get(RK));if(!r)return r;if(r.v==null)return null;try{const o=JSON.parse(r.v);return o&&o.f===2?o:null;}catch(e){return null;}};
  const set=async js=>{const r=await run('readwrite',st=>st.put(js,RK));return r===undefined?undefined:!!r;};
  /* v0.20.8(R46-03): 이관할 때만 읽는 v0.20.6의 확정 표지 {rev, n, legacy[]}(열쇠 sdr-state-v5). v0.20.5가 남긴 상태 전체(미확정일 수 있음 — R45-05)는 표지가 아니므로 쓰지 않음.
     돌려주는 값: undefined IndexedDB 없음 · false 읽기 오류 · null 표지 없음 · {rev,n,legacy} */
  const old=async()=>{const r=await run('readonly',st=>st.get(KEY));if(!r)return r;try{const o=typeof r.v==='string'?JSON.parse(r.v):r.v;return o&&typeof o==='object'&&!o.S&&Array.isArray(o.legacy)?{rev:o.rev||null,n:o.n==null?null:o.n,legacy:o.legacy}:null;}catch(e){return null;}};
  /* put(js): 주어진 상태를 확정 기록 + 사본으로 그대로 둠(시험에서 다른 탭 저장 흉내 · 상태 되돌리기용). 'null'이면 기록을 지움 */
  const put=async js=>{let o=null;try{o=JSON.parse(js||'null');}catch(e){}
    if(!o){const r=await run('readwrite',st=>st.delete(RK));return r===undefined?undefined:!!r;}
    const g=await get(),n=Math.max((g&&g.n)||0,o.n||0)+1;if(o.S)o.S._g=n;
    const out=JSON.stringify({f:2,cp:g===undefined?0:1,asof:o.asof,rev:o.rev||null,n,rg:o.rg||null,rt:o.rt||0,pd:o.pd||[],sd:o.sd||[],leg:Array.isArray(o.leg)?o.leg:((g&&g.leg)||[]),lgd:o.lgd!=null?o.lgd:((g&&g.lgd)||0),S:o.S});
    const ok=await set(out);if(ok!==false){try{localStorage.setItem(KEY,out);}catch(e){}}return ok;};
  return {get,set,put,old};})();
U.sdb=SDB;U.lastSid=()=>LASTSID;U.rg=()=>RG===undefined?undefined:(RG||'');
/* 확정 기록(g)과 사본(lo) 중 기준으로 삼을 값 — 사본은 ③일 때만.
   v0.20.8(R46-03): n 없는 사본(이전 판 탭이 쓴 값)은 「지금 확정 기록에서 이어진 값」임이 확인될 때만 새것 — 상태 안의 저장 세대 표시(S._g, 저장할 때마다 n과 같게 적음 · 이전 판 탭은 읽은 상태에 있던 값을 그대로 다시 씀)가
   확정 기록의 n 이상이어야 함. 표시가 없는 값(이관 전의 값)이나 더 낮은 값은 「목록에 없다」는 이유만으로 받아들이지 않음.
   확정 기록이 아직 없으면(이관) 사본에서 시작하되, v0.20.6의 확정 표지(mk)가 있으면 그 표지보다 뒤처진 사본에서는 이관하지 않고(err) 표지의 넘어선 목록을 이어받음 */
const sG=o=>o&&o.S&&typeof o.S._g==='number'?o.S._g:null;
function pick(lo,g,mk){
  if(!g){const leg=mk&&Array.isArray(mk.legacy)?mk.legacy.slice():[];
    /* v0.20.9(R47-02): v0.20.6 확정 표지가 있으면 「그 표지가 가리키는 사본」(같은 rev)이거나 그보다 뒤의 저장(n이 더 큼 — 표지 쓰기만 실패한 경우)일 때만 이관.
       사본이 없음 · 읽지 못함 · 뒤처짐 · 확인할 수 없는 n 없는 값이면 확정 기록을 만들지 않음(mig — 데모 초기화만 이 상태에서 새로 시작할 수 있음) */
    if(mk&&mk.n!=null&&!(lo&&lo.rev&&(lo.rev===mk.rev||(lo.n!=null&&lo.n>mk.n))))return {err:1,mig:1,n0:mk.n,leg:leg.slice(-50)};
    if(lo&&lo.n==null&&lo.rev&&leg.indexOf(lo.rev)<0)leg.push(lo.rev);
    return {o:use(lo),n0:Math.max((lo&&lo.n)||0,(mk&&mk.n)||0),leg:leg.slice(-50),gl:[]};}
  const leg=Array.isArray(g.leg)?g.leg:[];
  /* v0.20.18(GPT 56차 — 사장님 결정): 확정 기록이 있으면 n 없는 사본(이전 판 탭이 쓴 값)은 받아들이지도 합치지도 않음 — 이전 판 탭과의 동시 사용은 지원하지 않음.
     확정 기록에 아직 반영되지 않은 그런 사본이 보이면 oldc로 알려 안내만 함. 확정 기록이 없을 때(이관)는 위처럼 그 사본에서 시작 */
  const oldc=!!(lo&&lo.rev&&lo.rev!==g.rev&&lo.n==null&&leg.indexOf(lo.rev)<0);
  const newer=!!(lo&&lo.rev&&lo.rev!==g.rev&&lo.n!=null&&lo.n>(g.n||0));
  /* v0.20.10(R48-06): 사본을 기준으로 삼더라도 초기화 세대 · 초기화 시각 · 남은 저장 처리 목록은 확정 기록의 것을 이어받음(이전 판 탭이 쓴 사본에는 없음 — 잃으면 초기화 전 양식 · 남은 저장이 되살아남).
     rec: 확정 기록 자체 — 저장이 거절 · 실패했을 때 화면을 되돌릴 값(확정되지 않은 사본으로 되돌리지 않음) */
  if(newer){const u=use(lo);return {o:u&&Object.assign({},u,{rg:g.rg||null,rt:g.rt||0,pd:g.pd||[],sd:g.sd||[]}),rec:use(g),n0:Math.max(g.n||0,lo.n||0),leg:lo.n==null?leg.concat([lo.rev]):leg,gl:leg,g,foreign:1};}
  return {o:use(g),n0:g.n||0,leg,gl:leg,g,oldc};}   /* gl: 확정 기록에 적힌 넘어선 목록 그대로(이미 확정 기록에 들어간 이전 판 사본 — R49-01) */
/* 잠금 안 읽기 */
async function readTx(fo){const g=await SDB.get();if(g===false)return {err:1};
  if(g===undefined){const lo=lsAny();if(idbMode(lo))return {err:1};return {o:use(lo),idb:false,n0:(lo&&lo.n)||0,leg:[],gl:[],g:use(lo)};}   /* R46-01 */
  let mk=null;if(g===null){mk=await SDB.old();if(mk===false||mk===undefined)return {err:1};}
  const r=pick(fo&&g?fo:lsAny(),g,mk);return Object.assign(r,{idb:true});}   /* fo: 화면 불러오기 때 이 탭이 실제로 본 이전 판 사본(그 뒤 사본이 다르게 읽혀도 그 값으로 판단 — R48-01) */
const newRev=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const clone=x=>JSON.parse(JSON.stringify(x));
/* v0.20.16(R54-01 · 02): 같은 문서 판정 기준 — 이 쪽이 받은 이전 판 사본 f의 처리 기록이 상대 t에도 모두 있으면 f(같은 처리에서 나온 기록), 아니면 null */
/* v0.20.17(R55-01): 사본의 처리 기록이 모두 있을 때뿐 아니라 앞쪽 일부만 있을 때도(앞 사본을 다른 탭이 먼저 확정) 그 사본이 같은 문서 기준 — 기록별 판정은 reseq가 열쇠 · 내용으로(상대에 없는 뒤쪽 기록은 새 기록) */
const sameSrc=(b,f,t)=>window.RVPOP.logsHead(b,f,t)?clone(f):null;
/* 열쇠 순서와 무관한 비교용 문자열(v0.20.11) */
const canon=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,q)=>(a[q]=v[q],a),{}):v);
/* v0.20.12(R50-02): 넘어선 목록(leg)은 최근 50개 — 잘라 낼 때마다 그 확정의 세대를 lgd(목록 보존 하한)로 적음. 세대 표시가 lgd보다 낮은 이전 판 사본은 이미 반영된 뒤 목록에서 빠졌을 수 있어 확인할 수 없음 */
const LEGMAX=50;
function legFit(leg,lgd,n){leg=leg||[];lgd=lgd||0;return leg.length>LEGMAX?{leg:leg.slice(-LEGMAX),lgd:Math.max(lgd,n)}:{leg,lgd};}
const gLgd=g=>(g&&g.lgd)||0;
function pack(r,b){const rev=newRev(),n=(r.n0||0)+1;if(b.S)b.S._g=n;const L=legFit(r.leg,gLgd(r.g),n);
  return {rev,n,leg:L.leg,lgd:L.lgd,js:JSON.stringify({f:2,cp:r.idb?1:0,asof:ASOF,rev,n,rg:b.rg||null,rt:b.rt||0,pd:b.pd||[],sd:b.sd||[],leg:L.leg,lgd:L.lgd,S:b.S})};}
/* 다른 탭 알림(사본을 쓰지 못했거나 늦게 보일 때도 전달) */
const BCS=(()=>{try{return window.RVPOP.on||!window.BroadcastChannel?null:new BroadcastChannel('sdr-sync');}catch(e){return null;}})();
/* 확정: 기록 쓰기(성공 = 확정) → 사본 → 알림. IndexedDB가 없으면 사본이 확정 장소 */
async function commit(c,r){if(r.idb){if((await SDB.set(c.js))!==true)return false;try{localStorage.setItem(KEY,c.js);}catch(e){}}
  else{try{localStorage.setItem(KEY,c.js);}catch(e){return false;}}
  try{if(BCS)BCS.postMessage({n:c.n,rev:c.rev});}catch(e){}return true;}
let SSEQ=0,LASTSID=null,MINE=null,MINESID=null;   /* 저장 번호(sid) · 합치기 전 이 탭 상태(창을 떠날 때 남길 값) */
/* 사용자 · 초기화 세대가 바뀐 것을 이 탭에 반영(작업 세대 U.meGen을 올려 이전 화면 · 입력 창의 처리를 막음) */
let GENWHY='user',LASTCH=0;
const meBefore=nx=>{const me0=A.S&&A.S.me;if(nx!==undefined&&nx!==me0&&U.dsrPark)try{U.dsrPark();}catch(x){}return me0;};
const meAfter=me0=>{if(A.S.me===me0)return false;GENWHY='user';U.meGen++;A.dsrEdit=null;try{if(!$('#sheet').hidden)U.sheetX();}catch(x){}return true;};
/* 확정본 o를 이 탭 상태로 받아들임. 돌려주는 값: 0 변화 없음 · 1 사용자 바뀜 · 2 다른 탭의 초기화(이전 양식 · 보관분 무효, 초기화 전 첨부 정리 이어서 — R45-06) */
function adopt(o,meRef){const me0=meRef!==undefined?meRef:(A.S&&A.S.me),rg0=RG;
  if(A.S&&o.S.me!==A.S.me&&U.dsrPark)try{U.dsrPark();}catch(x){}
  A.S=parseS(o);REV=o.rev||null;RG=o.rg||null;RTM=o.rt||0;NGEN=gen(o,NGEN);if(Array.isArray(o.leg))LEG=o.leg;BASE=JSON.stringify(A.S);seen(A.S);A.undo=null;MINE=null;FAD=null;FO=null;
  let ch=0;
  if(rg0!==undefined&&RG!==rg0){ch=2;GENWHY='reset';if(U.dsrClear)U.dsrClear();U.meGen++;A.attTmp={};A.dsrEdit=null;RST={t:Date.now(),m:''};U.attSweep();}
  else if(A.S.me!==me0){ch=1;GENWHY='user';U.meGen++;A.dsrEdit=null;}
  U.syncUsers();recalc();LASTCH=ch;return ch;}
/* 초기화 전 첨부 정리(끝낸 초기화 세대는 표지로 적어 둠 — 어느 탭 · 다음 부팅에서든 이어서) */
U.attSweep=()=>{try{if(window.RVPOP.on||!U.att||!U.att.sweep||!RG||!RTM)return Promise.resolve(true);return Promise.resolve(U.att.sweep(RG,RTM)).catch(()=>false);}catch(e){return Promise.resolve(false);}};
/* v0.20.22(R60-01): 데모 초기화 저장이 기다리는 동안 이 탭 상태(A.S)가 다른 값으로 바뀌었더라도, 확정하는 것은 초기화를 누를 때 만든 초기 상태.
   같은 상태 객체를 이어 쓰면(초기화 직후 사용자 전환 등) 그대로 두고, 통째로 바뀌었을 때만 되돌림 */
const keepIni=opt=>{if(!opt||!opt.reset||!opt.ini||A.S===opt.ini.S)return false;A.S=opt.ini.S=parseS({S:JSON.parse(opt.ini.js)});A.undo=null;return true;};
/* 저장 1단계(동기): 거절 조건 · 남은 저장 합치기 · 다른 탭 저장분과 합치기. 처리할 수 없으면 c.rej */
function prep(opt,r){let o=r.o?clone(r.o):null;
  if(!o)o={asof:ASOF,rev:REV,S:JSON.parse(BASE||JSON.stringify(A.S)),rg:RG||null,rt:RTM||0,pd:[],sd:[]};
  const c={opt,o,me0:A.S&&A.S.me,merged:false};
  /* R44-04: 이 탭이 읽은 뒤 다른 탭이 데모를 초기화했으면 이 탭의 처리는 이전 세대 — 합치지 않음 */
  if(!opt.reset&&BASE!=null&&(o.rg||null)!==(RG||null)){c.rej='reset';return c;}
  keepIni(opt);MINE=JSON.stringify(A.S);MINESID=LASTSID;
  let S1=A.S;
  /* v0.20.11(R49-01): 이 탭 화면이 받아들인 이전 판 사본(FAD)이 이미 확정 기록에 들어갔는지 — 확정 기록의 넘어선 목록(gl)으로 잠금 안에서 확인 */
  const fadIn=!!(FAD&&!opt.reset&&Array.isArray(r.gl)&&r.gl.indexOf(FAD.rev)>=0);let thJ=null;
  /* v0.20.12(R50-02): 목록에 없어도, 그 사본이 지금 확정 세대보다 오래됐고 목록이 이미 잘려 나간 범위(목록이 가득 참 · 세대 표시 < 보존 하한)라면 반영 여부를 확인할 수 없음 —
     새 건으로 다시 넣지 않고 「이미 반영된 것」처럼 사본을 출발점으로 삼음(이 탭의 변경분만 합침) */
  const fadOld=!!(FAD&&!opt.reset&&!fadIn&&r.g&&FAD.g!=null&&FAD.g<(r.g.n||0)&&((Array.isArray(r.gl)&&r.gl.length>=LEGMAX)||FAD.g<gLgd(r.g)));
  /* v0.20.13(R51-01): 잠금 안에서 고른 기준(o)이 이 화면이 받아들인 사본과 다른 이전 판 사본이고, 그 사본을 이미 이어받았으면(처리 기록이 모두 있음) 받아들인 사본을 출발점으로 */
  /* v0.20.15(R53-01): 고른 기준(o — 이전 판 사본이든 확정 기록이든)과 확정 기록(r.g) 중 하나에 받아들인 사본 뒤의 처리 기록이 더 있으면 이어받음 */
  const fadCont=!!(FAD&&!opt.reset&&!fadIn&&!fadOld&&o&&o.S&&FAD.rev!==(o.rev||null)&&BASE!=null&&(window.RVPOP.logsAfter(JSON.parse(BASE),JSON.parse(FAD.js),o.S)||(r.g&&r.g.S&&window.RVPOP.logsAfter(JSON.parse(BASE),JSON.parse(FAD.js),r.g.S))));
  if(!opt.reset&&(o.rev||null)!==REV&&BASE!=null){   /* 다른 탭이 먼저 저장 → 합침 */
    /* v0.20.10: 이 탭 화면이 이미 받아들인 바로 그 이전 판 사본이 기준(o)이면, 합치기의 출발점도 그 사본(이 탭 상태 = 그 사본 + 이 탭의 처리) — 확정 기록을 출발점으로 삼으면 그 사본의 새 건을 양쪽이 따로 만든 것으로 보게 됨 */
    /* v0.20.11(R49-01): 그 사본이 이미 확정 기록에 들어갔으면(다른 탭이 먼저 반영) 역시 그 사본이 출발점 — 이 탭의 변경분만 합침. 이전: 이 탭이 아는 확정본에서 합쳐, 같은 판매를 한 번 더 확정하거나 그사이 취소한 판매를 되살렸음 */
    const b3=fadIn||fadOld||fadCont||(r.foreign&&FAD&&FAD.rev===(o.rev||null))?JSON.parse(FAD.js):JSON.parse(BASE);
    const th=clone(parseS(o));if(!r.foreign)thJ=canon(th);
    /* v0.20.20(R58-01): 다른 탭이 사용자를 변경해 먼저 확정했는데 이 탭은 이전 사용자로 처리했으면(이 탭의 처리가 사용자 전환이 아님) 합치지 않고 거절 — 이전 사용자의 양식으로 한 거래 자체가 무효(R24-01 규칙과 같음) */
    {const bS=JSON.parse(BASE),mS=JSON.parse(MINE);if((bS.me||null)!==(th.me||null)&&(mS.me||null)===(bS.me||null)&&canon(mS)!==canon(bS)){c.rej='user';return c;}}
    const r3=mergeIn(b3,JSON.parse(MINE),th,FAD?sameSrc(JSON.parse(BASE),JSON.parse(FAD.js),th):null);   /* R54-01: 이 탭이 받아들인 사본이 없으면 같은 문서 기준 없음(잠금 안에서 처음 본 사본의 기록은 이 탭의 기록과 별개) */   /* R53-02: 같은 문서 기준은 기준이 이전 판 사본일 때 그 사본만 */
    if(r3.cf.length){c.rej='conflict';c.cf=r3.cf;return c;}   /* ⑤ 같은 기록을 다른 탭이 먼저 바꿈 */
    if(r3.dup.length){c.rej='dup';c.dup=r3.dup;return c;}   /* 같은 대상의 문서를 다른 탭이 먼저 상신(v0.20.9) */
    S1=r3.m;c.merged=true;c.ren=r3.ren;}
  /* 이 탭이 받아들인 이전 판 사본은 이번 확정으로 확정 기록에 들어감 — 넘어선 목록에 적어 다른 탭 · 남은 저장이 다시 반영하지 않게 */
  const leg=(r.leg||[]).slice();if(FAD&&!opt.reset&&!fadOld&&leg.indexOf(FAD.rev)<0)leg.push(FAD.rev);
  /* 닫힌 탭의 남은 저장은 이 탭의 처리 다음 순서 — 이 탭 처리까지 반영한 상태에 합치고, 같은 기록이 겹치면 남은 저장 쪽을 버림(데모 초기화는 모두 버림 · 확정 뒤에 지움) */
  if(opt.reset)c.ab={done:pendKeys(),n:0,ch:0};
  else{const st={S:S1,pd:o.pd,sd:o.sd,rg:o.rg,leg,g:r.g,fc:r.foreign&&r.o?r.o.S:null};   /* fc: 잠금 안에서 고른 이전 판 사본(R52-01) */c.ab=absorb(st);o.pd=st.pd;if(c.ab.n){S1=st.S;c.merged=true;}}
  /* v0.20.11(R49-01): 합친 결과가 확정 기록과 같으면(이 탭이 보탤 것이 없음 — 이미 반영된 이전 판 사본만 본 경우) 확정하지 않고 그 기록을 받아들임(저장 세대를 올리지 않음) */
  if(thJ!=null&&!c.ab.ch&&canon(S1)===thJ){c.noop=1;}
  if(c.merged){meBefore(S1.me);A.S=parseS({S:S1});seen(A.S);MERGE++;}
  const sd=(Array.isArray(o.sd)?o.sd:[]).slice(-199);if(LASTSID&&!opt.reset)sd.push(LASTSID);
  c.t0=Date.now();c.rg=opt.reset?newRev():(o.rg||null);c.rt=opt.reset?c.t0:(o.rt||0);
  const rl=Object.assign({},r,{leg});
  if(c.noop){c.rev=o.rev||null;c.n=r.n0||0;c.leg=rl.leg;return c;}
  Object.assign(c,pack(rl,{S:A.S,pd:opt.reset?[]:(o.pd||[]),sd:opt.reset?[]:sd,rg:c.rg,rt:c.rt}));
  return c;}
/* 저장 3단계(동기): 확정 뒤 정리 · 안내 */
function done(c){const opt=c.opt;if(keepIni(opt)||opt.reset){U.syncUsers();recalc();}REV=c.rev;RG=c.rg;RTM=c.rt;NGEN=c.n;if(c.leg)LEG=c.leg;BASE=JSON.stringify(A.S);seen(A.S);MINE=null;FAD=null;FO=null;
  dropKeys(c.ab.done);   /* 저장이 확정된 뒤에만 남은 저장을 지움 */
  if(U.popSaved)U.popSaved();
  if(opt.after)try{opt.after(true);}catch(x){}
  const q=TQ;TQ=null;if(c.ab&&c.ab.rj)RJP=1;   /* v0.20.20(R58-01) · v0.20.21(R59-04): 아래 결과 안내와 함께 표시(없으면 저장 뒤 따로) */
  if(c.merged){A.undo=null;const uc=meAfter(c.me0);U.syncUsers();recalc();U.syncHooks.forEach(f=>{try{f();}catch(e){}});if(A.D)U.render();
    if(!opt.quiet||uc||(c.ren&&c.ren.length))toastNow(uc?'다른 탭에서 바꾼 사용자로 합쳐 저장했습니다. 이전 사용자의 입력 창은 닫았습니다.':c.ren&&c.ren.length?'다른 탭에서 먼저 저장한 내용과 합쳐 저장했습니다. 번호가 겹친 새 건은 다음 번호로 저장했습니다 — 「'+c.ren.map(x=>x[1]).slice(0,3).join(', ')+'」':c.ab.n?'닫힌 탭에 남아 있던 처리를 합쳐 저장했습니다.':'다른 탭에서 먼저 저장한 내용과 기록 단위로 합쳐 저장했습니다.');}
  else if(q)toastNow(q[0],q[1]);
  return true;}
/* 실패 · 거절: 이 탭의 처리를 버리고 방금 읽은 최신 확정본(o)으로 되돌린 뒤 알림. 확정된 것은 아무것도 없음 */
const RJT={user:'다른 탭에서 사용자를 변경해 이전 사용자로 실행한 처리는 저장하지 않았습니다. 바뀐 사용자로 화면을 다시 표시했습니다(이전 사용자의 입력 창은 닫음).',conflict:'다른 탭에서 같은 건을 먼저 처리해 방금 실행한 처리는 반영하지 않았습니다. 최신 화면에서 다시 확인해 주십시오.',dup:'다른 탭에서 같은 대상의 문서를 먼저 상신해 방금 실행한 처리는 반영하지 않았습니다. 최신 화면에서 다시 확인해 주십시오.',reset:'다른 탭에서 데모를 초기화해 방금 실행한 처리는 반영하지 않았습니다.',read:'저장소를 읽지 못해 저장하지 않았습니다. 잠시 후 다시 처리하십시오.'};
let FAILT=0,FAILN=0;   /* v0.20.10(R48-02): 저장이 거절 · 실패한 바로 그 처리 흐름에서는 뒤따르는 완료 안내를 띄우지 않음(잠금 없는 경로는 저장 결과가 곧바로 나와, 처리 뒤에 따로 내던 「등록 완료」 안내가 거절 안내를 덮었음) */
function fail(opt,o,me0,why){TQ=null;MINE=null;let ch=0;FAILT++;FAILN++;Promise.resolve().then(()=>{FAILT=Math.max(0,FAILT-1);});
  /* v0.20.12(R50-03): 화면을 확정본(또는 BASE)으로 되돌리므로 「화면이 받아들인 이전 판 사본」 표시도 버림 — 남기면 다음 저장이 그 사본을 반영한 것으로 넘어선 목록에 적고 내용은 빠짐 */
  FAD=null;FO=null;
  try{if(o)ch=adopt(o,me0);
    else{   /* 확정본을 읽지 못함: 이 탭이 마지막으로 읽거나 저장한 상태(BASE)로. 초기화는 BASE를 비워 두고 저장하므로 초기화 전 값(opt.keep)을 되살림 — 다음 저장이 빈 상태로 확정본을 덮지 않게(R46-02) */
      if(BASE==null&&opt.keep&&opt.keep.base!=null)BASE=opt.keep.base;
      if(BASE!=null){A.S=parseS({S:JSON.parse(BASE)});seen(A.S);A.undo=null;U.syncUsers();recalc();}}
    if(ch){try{if(!$('#sheet').hidden)U.sheetX();}catch(x){}}
    if(A.D)U.render();}catch(x){}
  if(opt.after)try{opt.after(false);}catch(x){}
  /* 사용자 처리가 아닌 자동 저장(이전 판 사본 반영 등)의 실패 — 읽기 실패 · 거절 포함, 사용자 처리 실패 안내와 구분(R50-03) */
  if(opt.quiet&&!opt.reset){toastNow('다른 탭에서 저장한 내용을 이 탭에서 확정하지 못했습니다. 입력하던 내용은 그대로입니다.');return false;}
  if(why&&RJT[why]&&!opt.reset){toastNow(RJT[why]);return false;}
  if(ch===1&&!opt.reset){toastNow('저장하지 못했습니다. 방금 실행한 처리는 반영되지 않았고, 다른 탭에서 바꾼 사용자로 화면을 다시 표시했습니다(이전 사용자의 입력 창은 닫음).');return false;}
  toastNow(opt.reset?'초기화하지 못했습니다. 브라우저 저장 공간을 확인하십시오. 기존 자료와 첨부는 그대로입니다.':'저장하지 못했습니다. 브라우저 저장 공간을 확인하십시오. 방금 실행한 처리는 반영되지 않았습니다.');return false;}
/* 잠금이 없는 브라우저: localStorage가 확정 장소, 동기 */
function saveRun(opt){opt=opt||{};const me0=A.S&&A.S.me;const lo=lsAny(),r={o:use(lo),idb:false,n0:(lo&&lo.n)||0,leg:[]};
  /* v0.20.9(R47-01): 이 프로필이 IndexedDB를 확정 장소로 쓴 적이 있으면, 잠금(Web Locks)을 쓸 수 없는 탭도 사본에 확정하지 않고 거절 — 확정 기록을 읽을 수 없기는 IndexedDB를 못 여는 탭과 같음 */
  if(idbMode(lo))return fail(opt,null,me0,'read');
  try{const c=prep(opt,r);if(c.rej)return fail(opt,r.o,me0,c.rej);if(!c.noop){localStorage.setItem(KEY,c.js);try{if(BCS)BCS.postMessage({n:c.n,rev:c.rev});}catch(e){}}return done(c);}catch(e){return fail(opt,r.o,me0);}}
/* 잠금 안: 확정 기록 읽기 → 합치기 → 확정 */
async function saveRunL(opt){opt=opt||{};const me0=A.S&&A.S.me;let r=null;
  try{r=await readTx(opt.foreign);if(r&&r.oldc)try{oldTab(lsAny());}catch(x){}   /* v0.20.18: 확정 기록에 없는 이전 판 사본은 합치지 않음 — 안내만 */
    if(r.err&&r.mig&&opt.reset)r={o:null,idb:true,n0:r.n0||0,leg:r.leg||[]};   /* 이관할 사본을 확인할 수 없는 프로필: 데모 초기화는 허용(R47-02) */
    if(r.err)return fail(opt,null,me0,'read');
    const back=r.foreign?r.rec:r.o;   /* 되돌릴 값은 확정 기록(R48-01) */
    const c=prep(opt,r);if(c.rej)return fail(opt,back,me0,c.rej);
    if(!c.noop&&!(await commit(c,r)))return fail(opt,back,me0);
    return done(c);}
  catch(e){return fail(opt,r&&(r.foreign?r.rec:r.o),me0);}}
/* 저장: 잠금이 있으면 잠금 안에서(결과는 U.saveWait), 없으면 바로 실행해 결과(true/false)를 돌려줌. 보기 전용 창은 false */
function saveS(opt){if(window.RVPOP.on)return false;if(BOOTERR)return false;   /* v0.20.19(R57-01): 확정 기록을 읽지 못한 채 시작한 화면은 저장하지 않음(다시 읽은 뒤에) */
  stampNew(A.S);if(!(opt&&opt.reset))LASTSID=TABID+':'+(++SSEQ).toString(36);PEND++;const fin=()=>{PEND=Math.max(0,PEND-1);};
  if(navigator.locks&&navigator.locks.request){SAVEP=navigator.locks.request(LOCKN,async()=>{try{return await saveRunL(opt);}finally{fin();if(OLDP||RJP)setTimeout(noteShow,0);}}).catch(()=>{fin();return false;});return true;}
  let ok=false;try{ok=saveRun(opt);}finally{fin();if(OLDP||RJP)setTimeout(noteShow,0);}SAVEP=Promise.resolve(ok);return ok;}   /* 잠금 없는 경로도 UI.saveWait()가 결과를 돌려줌(v0.20.9) */
/* 창을 떠날 때 저장이 남아 있으면 이 탭의 「남은 저장」(기준 상태 · 합치기 전 이 탭 상태 · 저장 번호 · 초기화 세대)만 적어 둠 — 다른 탭 · 다음 부팅이 잠금 안에서 처리 */
window.addEventListener('pagehide',()=>{if(PEND>0&&!window.RVPOP.on&&BASE!=null){try{localStorage.setItem(PK+TABID,'{"asof":'+JSON.stringify(ASOF)+',"base":'+JSON.stringify(BASE)+',"S":'+(MINE&&MINESID===LASTSID?MINE:JSON.stringify(A.S))+',"t":'+Date.now()+',"id":'+JSON.stringify(TABID+':'+Date.now().toString(36))+',"sid":'+JSON.stringify(LASTSID)+',"rg":'+JSON.stringify(RG||null)+(FAD?',"fr":'+JSON.stringify(FAD.rev)+',"fg":'+JSON.stringify(FAD.g==null?null:FAD.g)+',"fb":'+JSON.stringify(FAD.js):'')+(FO?',"fo":'+JSON.stringify(FO):'')+'}');}catch(e){}}});   /* fr · fb: 이 화면이 받아들인 이전 판 사본(R49-01) */
let JW=false;window.addEventListener('pagehide',()=>{if(PEND>0&&!window.RVPOP.on)JW=true;});
window.addEventListener('pageshow',e=>{if(e.persisted&&JW){try{location.reload();}catch(x){}}});   /* 뒤로 가기로 돌아온 탭: 남긴 저장은 다른 탭 · 다시 연 이 탭이 잠금 안에서 합침 — 이 탭은 새로 읽음 */
/* 다른 탭이 닫히며 남긴 저장이 있으면 이 탭이 잠금 안에서 합침 */
window.addEventListener('storage',e=>{if(e.key&&e.key.indexOf(PK)===0&&e.newValue&&A.D&&!window.RVPOP.on)saveS();});
const hasPend=()=>pendKeys().length>0;
/* 부팅 때(잠금 안): 확정 기록 + 남은 저장 → 확정(일반 저장과 같은 읽기 · 확정 규칙 — R45-04). 확정하지 못하면 남은 저장은 그대로 — 다음에 다시 */
async function absorbStored(){try{const r=await readTx();if(r.err)return;if(r.oldc){const lo=lsAny();if(lo&&lo.rev&&!OLDN.has(lo.rev))OLDB=lo.rev;}   /* v0.20.19(R57-04): 남은 저장을 확정하면 사본이 이 판 값으로 바뀌므로 — 여기서 본 이전 판 사본을 부팅 뒤 안내 */const o=r.o?clone(r.o):{asof:ASOF,rev:null,S:RV.newState(),rg:null,rt:0,pd:[],sd:[]};
  o.leg=(r.leg||[]).slice();o.g=r.g;o.fc=r.foreign&&r.o?r.o.S:null;const ab=absorb(o);delete o.g;delete o.fc;if(ab.ch){const c=pack(Object.assign({},r,{leg:o.leg}),{S:o.S,pd:o.pd,sd:o.sd||[],rg:o.rg||null,rt:o.rt||0});if(!(await commit(c,r)))return;}
  dropKeys(ab.done);if(ab.rj)RJP=1;}catch(e){}}   /* v0.20.21(R59-03): 버린 처리가 있으면 첫 화면을 만든 뒤 안내 */
/* v0.20.8(R46-06): 남은 저장이 있으면 그 저장의 약속을 기다리고, 약속이 이미 끝났는데도 남은 저장이 있으면 한 박자(매크로 태스크) 쉬었다가 다시 봄 —
   끝난 약속을 마이크로 태스크로 되풀이해 기다리면 잠금 · IndexedDB 콜백이 실행되지 못해 화면이 멈춤 */
U.saveWait=async()=>{let r=await SAVEP;while(PEND>0){const p=SAVEP;r=await p;if(PEND>0&&p===SAVEP)await new Promise(z=>setTimeout(z,15));}return r;};
U.pend=()=>PEND;
U.mergeN=()=>MERGE;
/* v0.19.0: 저장본을 다시 읽음(보기 전용 창에서 이 창 상태가 바뀌었을 때 되돌리기) */
U.rev=()=>REV;
/* v0.20.19(R57-03): 마지막으로 받아들인 · 확정한 상태(BASE)로 되돌림 — 사본을 다시 고르지 않음(이전 판 사본이 이관 값처럼 들어오지 않게) */
U.reloadS=()=>{A.S=BASE!=null?JSON.parse(BASE):loadS();seen(A.S);A.undo=null;U.syncUsers();recalc();};
U.saveS=saveS;
/* 다른 탭이 저장한 최신 상태를 불러옴. 불러왔으면 true. 실행 취소는 옛 상태로 되돌려 다른 탭의 기록을 지울 수 있으므로 버림 */
/* v0.11.7(GPT 21차 R21-01): 사용자 전환 횟수(작업 세대) — 다른 탭 동기화 · 직접 전환 · 시연 · 초기화(이 탭 · 다른 탭, v0.11.8)로 현재 사용자나 데이터가 바뀔 때마다 1씩 늘림.
   첨부 저장이 끝났을 때 고를 때와 값이 다르면(중간에 원래 사용자로 돌아왔더라도) 붙이지 않음 */
U.meGen=0;
let RECCHK=0,TOURP=0;
/* v0.20.21(R59-05): 확인이 끝나 화면을 바꿀 때도 다른 탭 알림과 같은 규칙(onRemote) — 사용자 · 초기화가 바뀌었으면 이전 입력 창을 닫고, 같은 사용자면 입력 중인 창은 그대로 */
function recChk(o){if(RECCHK)return;RECCHK=1;SDB.get().then(g=>{RECCHK=0;if(g&&typeof g==='object'){if(!(Array.isArray(g.leg)&&g.leg.indexOf(o.rev)>=0))oldTab(o);onRemote(g);}
  else if(g===null){MIGREV.add(o.rev);onRemote(o);}},()=>{RECCHK=0;});}
/* v0.20.19(R57-01): 확정 기록을 읽지 못한 채 시작한 화면 — 처리를 막고 다시 읽음. 읽으면 그 기록으로 화면을 다시 만듦 */
/* v0.20.20(R58-03): IndexedDB를 열지 못함(undefined)을 「모름」으로 볼지 — 일반 탭은 이 프로필이 IndexedDB를 쓴 적이 있으면, 보기 전용 창은 sdr-cp 표지가 있으면 */
const unkIdb=lo=>window.RVPOP.on?idbMode(null):idbMode(lo);
/* v0.20.21: 확정 기록을 못 읽음(false 읽기 오류 · undefined 열지 못함) — 「기록 없음」(null)과 구분 / 이 브라우저가 확정 기록을 읽을 수 있는 환경인지(IndexedDB · 잠금). 환경 자체가 없으면 다시 읽어도 소용없으므로 이전처럼 사본으로 열고 저장만 거절(R47-01) */
const unread=(g,lo)=>g===false||(g===undefined&&unkIdb(lo));
const IDBOK=()=>{try{return !!(window.indexedDB&&navigator.locks&&navigator.locks.request);}catch(e){return false;}};
/* 확인 중 띠: 처리가 막힌 동안 화면 맨 위에 계속 표시 — 지금 금액 · 사용자가 최신이 아닐 수 있음을 알림 */
function bootBar(){let b=document.getElementById('bootbar');if(!BOOTERR){if(b)b.remove();return;}
  if(!b){b=document.createElement('div');b.id='bootbar';b.className='bootbar';b.setAttribute('role','status');const m=document.querySelector('main');m.parentNode.insertBefore(b,m);}
  b.innerHTML=`<b>저장된 자료 확인 중</b> <span>${BOOTERR===2?'지금 표시한 사용자 · 금액은 최신이 아닐 수 있습니다. 저장소를 다시 읽고 있으며, 확인이 끝나면 최신 화면으로 바뀌고 처리할 수 있습니다.':'저장한 처리 내용이 아직 반영되지 않은 화면입니다. 저장소를 다시 읽고 있으며, 확인이 끝나면 최신 화면으로 바뀌고 처리할 수 있습니다.'}</span>`;}
const BOOTMSG='저장소를 읽지 못해 저장된 자료를 아직 표시하지 못했습니다. 다시 읽는 중입니다. 잠시 후 다시 처리하십시오.';
let BOOTRT=0;
function bootRetry(){if(!BOOTERR||BOOTRT)return;BOOTRT=1;SDB.get().then(g=>{BOOTRT=0;if(!BOOTERR)return;if(unread(g,lsAny())){setTimeout(bootRetry,1500);return;}
  if(BOOTERR===2&&g&&(g.rev||null)===REV)BOOTERR=0;   /* 표시하던 사본이 최신 확정본이었음 — 화면은 그대로 */
  else{const st=BOOTERR,me0=A.S.me,rg0=RG;if(st===2&&g&&g.S&&g.S.me!==me0&&U.dsrPark)try{U.dsrPark();}catch(x){}
    BOOTREC=g;A.S=loadS();A.undo=null;const uc=A.S.me!==me0,rc=st===2&&RG!==rg0;
    if(uc||rc){GENWHY=rc?'reset':'user';if(rc){if(U.dsrClear)U.dsrClear();A.attTmp={};}U.meGen++;A.dsrEdit=null;}
    U.syncUsers();recalc();if((uc||rc)&&!$('#sheet').hidden)U.sheetX();U.render();U.syncHooks.forEach(f=>{try{f();}catch(e){}});}
  bootBar();if(OLDB){OLDP=OLDB;OLDB=null;}noteShow();
  if(!window.RVPOP.on&&hasPend())saveS({quiet:1});   /* 읽지 못해 처리하지 못한 남은 저장 */
  try{U.attSweep();}catch(x){}   /* v0.20.20(R58-07): 정상 부팅처럼 초기화 전 첨부 정리 */
  if(TOURP){const t=()=>{if(TOURP&&!BOOTERR){TOURP=0;if(U.tourBoot)U.tourBoot();}};if(PEND>0)U.saveWait().then(t,t);else t();}},   /* v0.20.20(R58-02): 확정 기록 사용자 · 권한을 갖춘 뒤 시연 시작 */()=>{BOOTRT=0;setTimeout(bootRetry,1500);});}
const bootBlock=e=>{e.preventDefault();e.stopImmediatePropagation();toastNow(BOOTMSG);bootRetry();};
/* v0.20.20(R58-01): 확정 기록을 확인하는 동안(recChk)에는 처리를 막음 — 확인이 끝나 화면이 최신 확정 상태가 된 뒤 처리 */
const RCMSG='다른 탭에서 저장한 내용을 확인하는 중입니다. 잠시 후 다시 처리하십시오.';
const chkBlock=e=>{e.preventDefault();e.stopImmediatePropagation();toastNow(RCMSG);};
U.sync=src=>{if(!A.D||!A.S||PEND>0||BOOTERR)return false;try{const o=src||lsAny();if(!o||o.asof!==ASOF||!o.S||(o.rev||null)===REV)return false;
  if(o.n==null&&NGEN>0){if(LEG.indexOf(o.rev)<0)oldTab(o);return false;}
  /* v0.20.19(R57-02): 이 탭이 아직 확정을 모르는 세대(NGEN 0)여도 프로필에 확정 기록이 있을 수 있음(다른 탭의 첫 확정 알림이 늦음) — n 없는 사본은 바로 받아들이지 않고 확정 기록을 먼저 확인.
     기록이 있으면 그 기록을 불러오고 안내, 기록이 없음(이관)이 확인될 때만 그 사본을 받아들임 */
  if(o.n==null&&NGEN===0&&idbMode(o)&&!MIGREV.has(o.rev)){recChk(o);return false;}   /* v0.20.18: 확정 기록이 있는 프로필에서 이전 판 탭이 쓴 값 — 받아들이지 않고 안내만(이전 판 탭과 동시 사용 제외) */
  if(o.n!=null?o.n<NGEN:(NGEN>0&&!(sG(o)!=null&&sG(o)>=NGEN&&LEG.indexOf(o.rev)<0)))return false;   /* 이미 지나간 저장 세대 · 지금 확정본에서 이어지지 않은 이전 판 값(늦게 보인 사본 — R46-03) */
  if(o.n==null&&NGEN>0){if(o.rev===FREV)return false;return foreignIn(o);}   /* 확정 기록이 있는 프로필에서 이전 판 탭이 쓴 값 */
  adopt(o);U.syncHooks.forEach(f=>{try{f();}catch(e){}});return true;}catch(e){return false;}};
/* v0.20.10(R48-01 · 06): 이전 판 탭이 확정 기록에서 이어 쓴 사본(n 없음)을 화면이 보았을 때 — 그 값은 아직 확정 기록에 없으므로 「기준」으로 삼지 않고 곧바로 확정함.
   ① 이 탭이 아는 확정 세대에서 이어 쓴 값(세대 표시 = 이 탭의 저장 세대): 화면에 반영하고 기준(BASE · REV · 초기화 세대)은 확정 기록 그대로 둔 채 저장 → 저장 단계가 「확정 기록 대비 이 탭의 변경」으로 합쳐 확정.
      그 뒤 사본이 이전 값으로 읽히거나 다른 탭이 먼저 저장해도 이전 판 탭의 처리가 빠지지 않음(이전: 그 값을 기준으로 삼아, 사본이 달리 읽히면 다음 저장에서 「다른 탭이 지운 것」으로 합쳐졌음)
   ② 이 탭이 아직 못 본 세대에서 이어 쓴 값: 화면은 그대로 두고, 이 탭이 본 그 값을 들고 저장 단계에서 확정 기록과 대조해 확정(opt.foreign) */
function foreignIn(o){FREV=o.rev;
  if(sG(o)!==NGEN){FO=o;saveS({foreign:o,quiet:1});return false;}
  const me0=A.S.me;if(o.S.me!==me0&&U.dsrPark)try{U.dsrPark();}catch(x){}
  A.S=parseS(o);FAD={rev:o.rev,js:JSON.stringify(A.S),g:sG(o)};A.undo=null;MINE=null;if(A.S.me!==me0){GENWHY='user';U.meGen++;A.dsrEdit=null;}
  U.syncUsers();recalc();saveS({quiet:1});U.syncHooks.forEach(f=>{try{f();}catch(e){}});return true;}
U.syncHooks=[];   /* v0.13.2(R28-04): 다른 탭 저장분을 불러온 뒤 열린 입력 창의 안내를 새 값으로(입력값은 그대로) */
function recalc(){RV.ccSync(A.S,A.D.M0);RV.authSync(A.D,A.S);if(RV.admNorm(A.D,A.S))saveS();A.fs=RV.admAll(A.D,A.S);A.L=RV.build(A.D,A.S);A.adm=RV.admLedger(A.D,A.S,A.L);A.inC=null;{const c=A.S.cfg;c.cc=Object.assign({add:[],nm:{},off:{},ag:{},up:{},bud:{},bud0:null},c.cc||{});RV.ccBudSeed(A.D,A.S,A.L);}}
/* onFail(v0.20.7): 저장이 거절 · 실패해 이 처리가 반영되지 않았을 때 부르는 뒷정리(예: 작성하던 판매 보고 · 의견을 보관) — 화면을 최신 확정본으로 되돌린 뒤에 부름 */
U.act=(label,fn,onFail)=>{if(BOOTERR){toastNow(BOOTMSG);if(onFail)onFail();return;}const prev=JSON.stringify(A.S);fn(A.S);A.S.v++;(A.S.log=A.S.log||[]).push({t:Date.now(),m:label,u:A.S.me});if(A.S.log.length>300)A.S.log.shift();recalc();A.undo=prev;if(saveS(onFail?{after:ok=>{if(!ok)onFail();}}:undefined)===false){U.render();return;}U.render();U.toast(label,true);};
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
  {id:'ru-au',nm:'운임 승인(승인 번호 발행) ↔ 심사',a:['fare'],b:['audit'],why:'할인 · 무상의 근거를 만드는 사람이 그 근거로 발권된 항공권까지 심사하면 조건 위반을 스스로 은폐할 수 있습니다.'}];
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
let tt=0;U.toast=(msg,undo)=>{if(FAILT>0)return;if(PEND>0){TQ=[msg,undo];return;}toastNow(msg,undo);};
function toastNow(msg,undo){const e=$('#toast'),add=[];if(RJP&&msg!==RJMSG)add.push(RJMSG);if(OLDP&&msg!==OLDMSG)add.push(OLDMSG);const ex=add.length>0;   /* v0.20.19(R57-05): 안내를 기다리는 이전 판 사본이 있으면 이 안내 아래에 함께(실행 취소 단추는 그대로) */
  e.innerHTML=(ex?`<span><span>${esc(msg)}</span>${add.map(x=>`<span class="tn2">${esc(x)}</span>`).join('')}</span>`:`<span>${esc(msg)}</span>`)+(undo&&A.undo?'<button type="button" data-act="undo">실행 취소</button>':'');
  RJP=0;if(OLDP){OLDN.add(OLDP);OLDP=null;}e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,undo?9000:ex||msg===OLDMSG||msg===RJMSG?8000:3500);}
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
  reset:()=>{if(BOOTERR){toastNow(BOOTMSG);bootRetry();return;}   /* v0.20.22(R60-01): 저장된 기록을 확인하는 동안에는 초기화도 시작하지 않음 — 화면 · 시연 · 실행 취소를 바꾸기 전에 확인 */
    if(U.tourStop)U.tourStop();if(!$('#sheet').hidden)U.sheetX();   /* v0.11.9(23차 R23-02) */
    /* v0.20.3(R41-03): 초기 상태를 먼저 저장하고, 저장이 확정된 뒤에만 초기화 표지 · 보관분 · 첨부 삭제 · 화면 이동 · 완료 안내.
       저장에 실패하면 지금 저장본으로 되돌리고 실패만 알림(첨부 · 표지 그대로). 초기화는 합치지 않고 덮어씀(v0.19.0) */
    const keep={base:BASE!=null?BASE:JSON.stringify(A.S)};A.S=RV.newState();const ini={S:A.S,js:JSON.stringify(A.S)};BASE=null;A.undo=null;U.syncUsers();recalc();   /* v0.20.22(R60-01): 확정할 초기 상태를 이 저장이 따로 가짐 */
    saveS({reset:1,keep,ini,after:ok=>{if(!ok)return;
      try{localStorage.setItem('sdr-reset',Date.now().toString(36));}catch(e){}if(U.dsrClear)U.dsrClear();GENWHY='reset';U.meGen++;
      A.dsrEdit=null;A.feed=null;A.fdSrc=null;A.fdMap=null;A.bsp=null;A.bsErr='';A.anUp=null;A.anErr='';A.attTmp={};
      try{localStorage.removeItem('sdr-intro');}catch(e){}U.go('dash');
      /* v0.20.4(R42-05) · v0.20.7(R45-06): 초기화 전 첨부 정리 결과를 확인한 뒤 안내. 이 탭이 마치지 못해도(떠남 · 오류) 초기화 세대를 본 다른 탭 · 다음 부팅이 이어서 정리 */
      const fin=c=>toastNow(c===false?'자료는 초기 상태로 복원했지만 첨부 정리는 완료하지 못했습니다. 다른 탭이나 다음에 열 때 이어서 정리합니다.':'데모를 초기 상태로 복원했습니다.');
      U.attSweep().then(fin,()=>fin(false));}});},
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
const blockStale=(e,el)=>{e.preventDefault();e.stopImmediatePropagation();const s=el&&el.closest&&el.closest('#sheet');if(s&&!$('#sheet').hidden)U.sheetX();U.render();U.toast(GENWHY==='reset'?'데모가 초기화되어 이전 화면의 처리를 실행하지 않았습니다. 최신 화면에서 다시 처리하십시오.':'사용자가 바뀌어 이전 화면의 처리를 실행하지 않았습니다. 바뀐 사용자로 다시 처리하십시오.');};
/* v0.20.2(R40-02): 이 탭 저장이 끝나기 전(다른 탭 저장분을 아직 합치지 않은 화면)에는 처리 단추 · 제출을 실행하지 않음 — 저장이 끝나면 최신 상태로 다시 그림 */
U.VIEWACT=new Set(['set','go','sheetX','term','why','introX','popMain','popBack','popOpen','lang','print','calPrint','calGo','gridCsv','repCsv','glCsv','sampleCsv','masterDl','attView','dsrView','hvPlay','txClear','ccPick','bdOpen','hnOpen','cpCsv','tip']);
U.pendNote=()=>{toastNow('저장 중입니다. 잠시 후 최신 화면에서 다시 처리하십시오.');SAVEP.then(()=>{if(A.D&&!PEND){U.sync();U.render();}});};   /* 비동기 처리(첨부 확인 뒤 등)도 씀(R41-02) */
/* v0.20.12(R50-04): 불러오기가 시작한 저장이 그 자리에서 실패한 경우(잠금 없는 탭 — 대기 수는 이미 0) — 실패 안내는 이미 떴으므로 처리만 막음(입력 유지) */
const failBlock=e=>{e.preventDefault();e.stopImmediatePropagation();};
const pendBlock=e=>{e.preventDefault();e.stopImmediatePropagation();U.pendNote();};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;if(BOOTERR&&!U.VIEWACT.has(b.dataset.act)){bootBlock(e);return;}if(RECCHK&&!U.VIEWACT.has(b.dataset.act)){chkBlock(e);return;}if(PEND>0&&!U.VIEWACT.has(b.dataset.act)){pendBlock(e);return;}const f0=FAILN,sy=U.sync();if(!U.VIEWACT.has(b.dataset.act)){if(PEND>0){pendBlock(e);return;}if(FAILN!==f0){failBlock(e);return;}if(RECCHK){chkBlock(e);return;}}if(sy)syncNote();if(stale(b))blockStale(e,b);},true);
/* v0.20.11(R49-03): 불러오기(U.sync)가 저장을 시작했으면(이전 판 사본을 본 탭이 곧바로 확정) 그 저장이 끝날 때까지 이 처리도 실행하지 않음 — 입력은 그대로 둠 */
document.addEventListener('submit',e=>{const ok=!(e.target&&e.target.id==='findF');if(BOOTERR&&ok){bootBlock(e);return;}if(RECCHK&&ok){chkBlock(e);return;}if(PEND>0&&ok){pendBlock(e);return;}const f0=FAILN,sy=U.sync();if(ok){if(PEND>0){pendBlock(e);return;}if(FAILN!==f0){failBlock(e);return;}if(RECCHK){chkBlock(e);return;}}if(sy)syncNote();if(stale(e.target))blockStale(e,e.target);},true);
document.addEventListener('change',e=>{const t=e.target;if(!t||!(t.type==='file'||(t.closest&&t.closest('select[data-perm]'))))return;if(BOOTERR||RECCHK){try{if(t.type==='file')t.value='';}catch(x){}if(BOOTERR)bootBlock(e);else chkBlock(e);return;}if(PEND>0){try{if(t.type==='file')t.value='';}catch(x){}pendBlock(e);return;}const f0=FAILN,sy=U.sync();if(PEND>0||FAILN!==f0||RECCHK){try{if(t.type==='file')t.value='';}catch(x){}if(PEND>0)pendBlock(e);else if(RECCHK)chkBlock(e);else failBlock(e);return;}if(sy)syncNote();},true);
/* 다른 탭이 저장하면 불러와 화면을 다시 그림. 이 화면에 입력 중인 값이 있으면 지우지 않도록 다시 그리지 않고 알림만(처리 단추를 누를 때 최신 상태로 처리) */
const typing=()=>{const f=document.activeElement;if(f&&f.closest&&f.closest('#pg,#sheet')&&/^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName))return true;
  return [...document.querySelectorAll('#pg input,#pg textarea,#pg select')].some(e=>e.type==='checkbox'||e.type==='radio'?e.checked!==e.defaultChecked:e.tagName==='SELECT'?[...e.options].some(o=>o.selected!==o.defaultSelected):e.type==='file'?!!(e.files&&e.files.length):e.value!==e.defaultValue);};
/* 다른 탭의 데모 초기화 — 보관분 무효(v0.11.3). v0.11.8(GPT 22차 R22-01): 초기화 전 양식 · 대기 중 첨부도 무효 — 세대 값(U.meGen)을 올리고,
   열린 양식(시트)을 닫고 양식별 첨부 목록을 비움. 사용자가 같아도 적용 */
/* v0.11.9(23차 R23-01): 초기화는 표지(sdr-reset) → 상태 저장 순으로 두 번 알려 옴. 초기화 알림을 3초 동안 기억해 뒤이은 '불러왔습니다' 알림이 덮지 않게 함 */
let RST=null;
/* v0.20.7: 다른 탭의 확정을 불러와 화면에 반영 — 사본 알림(storage)과 BroadcastChannel 알림(기록을 직접 읽음) 공통. 초기화는 확정본의 초기화 세대(rg)로 알아봄 */
function onRemote(src){if(!A.D||!U.sync(src))return;const ch=LASTCH,op=!!ch&&!$('#sheet').hidden;if(op)U.sheetX();   /* R24-01 · R22-01: 사용자 · 초기화가 바뀌면 이전 화면 · 입력 창을 남기지 않음 */
  if(ch===2&&RST)RST.m=op?'다른 탭에서 데모를 초기화해 열려 있던 입력 창을 닫았습니다.':'다른 탭에서 데모를 초기화했습니다.';
  const rs=RST&&RST.m&&Date.now()-RST.t<3000?RST.m:'',uc=ch===1;
  const keepV=!rs&&!uc&&(!$('#sheet').hidden||typing());if(!keepV)U.render();else STALEV=true;if(U.tourBar)U.tourBar();U.toast(rs||(uc?(op?'다른 탭에서 사용자를 변경해 열려 있던 입력 창을 닫고 화면을 다시 표시했습니다.':'다른 탭에서 사용자를 변경해 화면을 다시 표시했습니다.'):keepV?'다른 탭에서 저장한 내용을 불러왔습니다. 입력 중인 화면은 그대로 두었습니다.':'다른 탭에서 저장한 내용을 불러왔습니다.'));}
window.addEventListener('storage',e=>{if(e.key===KEY)onRemote();});
if(BCS)BCS.onmessage=e=>{const d=e.data;if(!d||!A.D||PEND>0||d.rev===REV||(d.n||0)<NGEN)return;
  SDB.get().then(g=>{if(g&&PEND===0&&g.rev!==REV&&(g.n||0)>=NGEN)onRemote(g);});};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b){const f=ACT[b.dataset.act];if(f){e.preventDefault();if(!U.allow(b.dataset.act,b.dataset)){U.toast('처리 권한이 없습니다. 조회만 가능합니다.');return;}f(b.dataset,b);}return;}
  const r=e.target.closest('tr[data-go]');if(r&&!e.target.closest('a,button')){U.go(r.dataset.go);return;}
  if(e.target.id==='sheet')U.sheetX();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheet').hidden)U.sheetX();if(e.key==='Enter'){const r=e.target.closest&&e.target.closest('tr[data-go]');if(r)U.go(r.dataset.go);}});
document.addEventListener('change',e=>{const s=e.target.closest&&e.target.closest('[data-set]');if(!s)return;const [a,b]=s.dataset.set.split('.');let v=s.value;if(/^-?\d+$/.test(v))v=+v;P[a][b]=v;P.gn=60;if(a==='tx'){P.tx.n=40;if(b==='cont')P.tx.rt='';}U.render();});
$('#findF').addEventListener('submit',e=>{e.preventDefault();P.tx={q:$('#findQ').value.trim(),t:'',cont:'',rt:'',sm:'',st:'',per:'',n:40};U.go('tx');});
window.addEventListener('hashchange',()=>{U.render();window.scrollTo(0,0);$('#pg').focus({preventScroll:true});});

U.boot=()=>{$('#asof').textContent=ASOF+' ('+DW[dowOf(RV.dnum(ASOF))]+')';
  setTimeout(()=>{A.D=RV.gen(ASOF);const go=()=>{A.S=loadS();U.syncUsers();RV.ccSync(A.S,A.D.M0);RV.authSync(A.D,A.S);if(RV.admNorm(A.D,A.S))saveS();A.fs=RV.admAll(A.D,A.S);{const D=A.D,o=new Int32Array(D.n);for(let i=0;i<D.n;i++)o[i]=i;A.ord=o.sort((x,y)=>D.iss[y]-D.iss[x]||y-x);}
    recalc();P.flowM=A.D.M0;P.cl.m=A.D.M0-1;P.rp.m=A.D.M0-1;P.rp.day=A.D.T-1;P.dash.m=A.D.M0-1;P.rp2.fday=A.D.T-1;U.render();if(U.tourBoot){if(BOOTERR)TOURP=1;else U.tourBoot();}};   /* v0.20.20(R58-02): 확정 기록을 읽지 못한 동안 시연을 시작하지 않음 — 읽은 뒤 한 번 */
    /* v0.20.2(R40-01): 닫힌 탭이 남긴 저장이 있으면 화면을 만들기 전에 잠금 안에서 저장본에 먼저 합침(그 뒤에 읽고 시연 복원 등 이 탭 처리) */
    /* v0.20.7: 그다음 확정 기록을 읽어 화면의 기준으로(사본이 늦거나 비어 있어도 확정본으로 시작) · 초기화 전 첨부 정리가 남았으면 이어서 */
    /* v0.20.19(R57-01): 확정 기록 읽기가 한때 실패하면 몇 번 다시 읽음(그래도 실패하면 loadS가 처리를 막은 채 시작하고 bootRetry로 계속 읽음) */
    const rd=async()=>{let g;for(let i=0;i<5;i++){g=await SDB.get();if(!unread(g,lsAny())||(g===undefined&&!IDBOK()))break;await new Promise(z=>setTimeout(z,120*(i+1)));}return g;};   /* v0.20.21: 저장소를 열지 못한 경우(undefined)도 다시 엶 */
    const pre=(!window.RVPOP.on&&hasPend()&&navigator.locks&&navigator.locks.request)?navigator.locks.request(LOCKN,()=>rd().then(absorbStored)).catch(()=>{}):Promise.resolve();   /* 저장소가 열린 것을 확인한 뒤 남은 저장을 처리 */
    pre.then(rd).then(g=>{BOOTREC=g;},()=>{BOOTREC=false;}).then(()=>{go();if(BOOTF){BOOTF=0;if(!window.RVPOP.on)saveS({quiet:1});}
      bootBar();if(BOOTERR){toastNow(BOOTMSG);setTimeout(bootRetry,1500);}else{if(OLDB){OLDP=OLDB;OLDB=null;}noteShow();}U.attSweep();});},30);};
})();
