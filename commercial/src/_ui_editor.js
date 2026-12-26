/* ══════════ 문서 편집기(3.46.0) — 기안문 · 품의서 · 시행문 · 사규 · 매뉴얼 · 게시판이 함께 씀 ══════════
   보기 세 가지: 편집기(보이는 그대로) · HTML(원본 수정) · 텍스트(마크다운 비슷한 글). 어느 쪽에서 수정해도 저장은 같은 「정해진 덩어리」로만 —
   문단 · 제목 1~3 · 목록(단계 0~3) · 표 · 구분선, 글자 표시(굵게 · 기울임 · 밑줄 · 취소선 · 색 5가지 · 형광 · 크게/작게), 정렬(좌 · 중 · 우 · 양쪽) · 들여쓰기 1~4.
   붙여 넣기(워드 · 한글 · 웹)는 이 덩어리로 변경해서 살림 — 스크립트 · 그림 · 낯선 서식은 버림. 서버(gwRich)가 같은 규칙으로 다시 확인함.
   드롭다운 없이 단추만. 화면 글자는 한/영 문구표(TX) — 영어판 준비 */
const SDL={lang:(()=>{try{return localStorage.getItem('sdLang')==='en'?'en':'ko';}catch(e){return 'ko';}})()};
try{if(SDL.lang==='ko'){const x=localStorage.getItem('sdLangX');if(x&&/^[a-z]{2,3}(-[a-z0-9]{2,4})?$/.test(x))SDL.cust=x;}}catch(e){}   /* 3.141.0 G4 관리자가 추가한 언어(코드) — 한국어 화면 위에 문구표로 변경해 보임 */
const DL_EN={감사기록:'AuditLog',회사자료:'CompanyData',사용자:'Users',접속현황:'SignIns',보안기록:'SecurityLog',부서근태:'DeptAttendance',검색:'filtered',계정:'Account',조직도:'OrgChart',직원:'Employees',일괄등록:'BulkUpload',양식:'Template',인사명단:'HRList',인사기록:'HRRecords',조직개편안:'ReorgPlan',시행일미정:'NoDate',공급동향:'Capacity',노선:'Route',원자료:'RawData',기번좌석표:'AircraftSeats',노선항공사탑승률:'RouteAirlineLoadFactor',급여기준:'PayTerms',스케줄:'Schedule',근무표:'Roster',확정:'Confirmed',초안:'Draft',영업실적:'SalesResults',보고서:'Report',운임등급:'FareClass',예약시점:'BookingWindow',노선수익성:'RouteProfitability',계획양식:'PlanTemplate',월간영업실적:'MonthlySales',지점보고:'StationReport',일일:'Daily',주간:'Weekly',월간:'Monthly',교육관리대장:'TrainingLedger',입력:'Entries',백업:'Backup',문구표:'TextTable'};
const dlNm=n=>SDL.lang==='en'?String(n).replace(/[가-힣]+/g,w=>DL_EN[w]||w):n;   /* 3.149.0 영어 화면: 내려받는 파일 이름의 정해진 말만 영어로(부서 · 지점 이름은 그대로) */
const tL=(k,e)=>SDL.lang==='en'?e:k;   /* 3.139.0 영어판: 숫자 · 이름이 섞인 문장은 만드는 곳에서 두 언어로 */
const TX={ko:{
  'ed.mode.ed':'편집기','ed.mode.html':'HTML','ed.mode.txt':'텍스트','ed.undo':'되돌리기','ed.redo':'다시 하기',
  'ed.p':'본문','ed.h1':'제목 1','ed.h2':'제목 2','ed.h3':'제목 3','ed.b':'굵게','ed.i':'기울임','ed.u':'밑줄','ed.s':'취소선',
  'ed.sm':'작은 글자','ed.lg':'큰 글자','ed.c0':'기본 색','ed.cR':'빨강','ed.cB':'파랑','ed.cG':'초록','ed.cO':'주황','ed.cM':'회색','ed.hl':'형광','ed.hl0':'형광 해제','ed.clr':'서식 해제',
  'ed.al':'왼쪽 맞춤','ed.ac':'가운데 맞춤','ed.ar':'오른쪽 맞춤','ed.aj':'양쪽 맞춤','ed.ul':'글머리 목록','ed.ol':'번호 목록','ed.in':'들여쓰기','ed.out':'내어쓰기',
  'ed.tbl':'표','ed.hr':'구분선','ed.full':'전체 화면','ed.full0':'전체 화면 닫기','ed.tpl':'기본 문안 불러오기',
  'ed.t.ra':'위 행 추가','ed.t.rb':'아래 행 추가','ed.t.cl':'왼쪽 열 추가','ed.t.cr':'오른쪽 열 추가','ed.t.dr':'행 삭제','ed.t.dc':'열 삭제','ed.t.hd':'머리글 행','ed.t.del':'표 삭제','ed.t.lb':'표',
  'ed.n':'{0}자','ed.max':'본문은 최대 40,000자까지 입력할 수 있습니다.','ed.htmlHint':'HTML 수정 후 「편집기」를 누르면 허용된 서식으로 정리됩니다. 스크립트 · 이미지 · 지원하지 않는 서식은 제외됩니다.',
  'ed.txtHint':'# 제목 · - 글머리 기호 · 1. 번호(공백 2칸마다 1단계) · | 표 | · --- 구분선','ed.tblMax':'표는 최대 12열 × 60행입니다.',
  'tpl.pum':[['h2','1. 품의 목적'],['p',''],['h2','2. 추진 내용'],['ol',['','']],['h2','3. 소요 예산'],['p','아래 내역 표와 같습니다.'],['h2','4. 기대 효과'],['p',''],['h2','5. 붙임'],['p','']],
  'tpl.gian':[['p','1. 관련: '],['p','2. 위 호와 관련하여 아래와 같이 시행하고자 하오니 검토 후 재가하여 주시기 바랍니다.'],['ol',['','']],['p',''],['p','붙임  1부.  끝.']],
  'tpl.sihang':[['p','1. 귀사의 무궁한 발전을 기원합니다.'],['p','2. '],['ol',['','']],['p',''],['p','붙임  1부.  끝.']],
  'tpl.f_minutes':[['h2','1. 요약'],['p',''],['h2','2. 결정 사항'],['ol',['']],['h2','3. 조치 사항'],['tbl',[['내용','담당','기한'],['','',''],['','','']]],['h2','4. 안건별 논의'],['p',''],['h2','5. 참석'],['p','']],
  'tpl.f_report':[['h2','1. 요약'],['p',''],['h2','2. 핵심 지표'],['tbl',[['지표','이번 기간','앞 기간','목표'],['','','',''],['','','','']]],['h2','3. 추진 실적'],['ul',['','']],['h2','4. 문제점과 대책'],['tbl',[['문제점','원인','대책','담당 · 기한'],['','','',''],['','','','']]],['h2','5. 다음 기간 계획'],['ul',['']]],
  'tpl.f_result':[['h2','1. 개요'],['p',''],['h2','2. 추진 결과'],['ul',['','']],['h2','3. 성과 및 시사점'],['p','']],
  'tpl.f_coop':[['p','1. 관련: '],['p','2. 아래와 같이 업무 협조를 요청하오니 협조하여 주시기 바랍니다.'],['h3','가. 협조 내용'],['p',''],['h3','나. 회신 방법'],['p',''],['p','끝.']],
  'tpl.f_tripd':[['h2','1. 출장 목적'],['p',''],['h2','2. 출장 일정'],['ol',['','']],['h2','3. 동행자'],['p','']],
  'tpl.f_tripi':[['h2','1. 출장 목적'],['p',''],['h2','2. 출장 일정(현지 시각)'],['ol',['','']],['h2','3. 방문처 · 면담자'],['ul',['']],['h2','4. 동행자'],['p','']],
  'tpl.f_triprep':[['h2','1. 출장 개요'],['p',''],['h2','2. 주요 활동'],['ol',['','']],['h2','3. 결과 및 후속 조치'],['p','']],
  'tpl.f_safety':[['h2','1. 발생 개요(일시 · 장소 · 관련 편명)'],['p',''],['h2','2. 발생 경위'],['p',''],['h2','3. 원인(추정)'],['p',''],['h2','4. 재발 방지 제안'],['p','']],
  'tpl.f_hire':[['h2','1. 채용 사유'],['p',''],['h2','2. 담당 업무'],['ul',['']],['h2','3. 자격 요건'],['ul',['','']],['h2','4. 우대 사항'],['ul',['']]],
  'tpl.f_promo':[['h2','1. 목적'],['p',''],['h2','2. 집행 계획(매체 · 기간 · 대상)'],['ul',['','']],['h2','3. 기대 효과(예상 판매 · 탑승률)'],['p','']]
},en:{
  'ed.mode.ed':'Editor','ed.mode.html':'HTML','ed.mode.txt':'Text','ed.undo':'Undo','ed.redo':'Redo',
  'ed.p':'Body','ed.h1':'Heading 1','ed.h2':'Heading 2','ed.h3':'Heading 3','ed.b':'Bold','ed.i':'Italic','ed.u':'Underline','ed.s':'Strikethrough',
  'ed.sm':'Small text','ed.lg':'Large text','ed.c0':'Default color','ed.cR':'Red','ed.cB':'Blue','ed.cG':'Green','ed.cO':'Orange','ed.cM':'Gray','ed.hl':'Highlight','ed.hl0':'Remove highlight','ed.clr':'Clear formatting',
  'ed.al':'Align left','ed.ac':'Center','ed.ar':'Align right','ed.aj':'Justify','ed.ul':'Bulleted list','ed.ol':'Numbered list','ed.in':'Indent','ed.out':'Outdent',
  'ed.tbl':'Table','ed.hr':'Divider','ed.full':'Full screen','ed.full0':'Exit full screen','ed.tpl':'Template',
  'ed.t.ra':'Row above','ed.t.rb':'Row below','ed.t.cl':'Column left','ed.t.cr':'Column right','ed.t.dr':'Delete row','ed.t.dc':'Delete column','ed.t.hd':'Header row','ed.t.del':'Delete table','ed.t.lb':'Table',
  'ed.n':'{0} chars','ed.max':'The body is too long (40,000 characters max)','ed.htmlHint':'Edit the HTML, then press “Editor” to tidy it into the allowed formatting. Scripts, images and unknown styles are dropped.',
  'ed.txtHint':'# Heading · - Bullet · 1. Number (two spaces per level) · | Table | · --- Divider','ed.tblMax':'Tables can have up to 12 columns × 60 rows.',
  'tpl.pum':[['h2','1. Purpose'],['p',''],['h2','2. Plan'],['ol',['','']],['h2','3. Budget'],['p','See the cost table below.'],['h2','4. Expected benefits'],['p',''],['h2','5. Attachments'],['p','']],
  'tpl.gian':[['p','1. Reference: '],['p','2. In connection with the above, we request approval to proceed as follows.'],['ol',['','']],['p',''],['p','Attachment: 1 copy.  End.']],
  'tpl.sihang':[['p','1. We extend our best wishes for your continued success.'],['p','2. '],['ol',['','']],['p',''],['p','Attachment: 1 copy.  End.']],
  'tpl.f_minutes':[['h2','1. Summary'],['p',''],['h2','2. Decisions'],['ol',['']],['h2','3. Action items'],['tbl',[['Action','Owner','Due'],['','',''],['','','']]],['h2','4. Discussion by item'],['p',''],['h2','5. Attendance'],['p','']],
  'tpl.f_report':[['h2','1. Summary'],['p',''],['h2','2. Key figures'],['tbl',[['Measure','This period','Previous','Target'],['','','',''],['','','','']]],['h2','3. Results'],['ul',['','']],['h2','4. Issues and actions'],['tbl',[['Issue','Cause','Action','Owner, due'],['','','',''],['','','','']]],['h2','5. Plan for the next period'],['ul',['']]],
  'tpl.f_result':[['h2','1. Overview'],['p',''],['h2','2. Results'],['ul',['','']],['h2','3. Achievements and lessons'],['p','']],
  'tpl.f_coop':[['p','1. Reference: '],['p','2. We request your cooperation on the following.'],['h3','a. Request'],['p',''],['h3','b. How to reply'],['p',''],['p','End.']],
  'tpl.f_tripd':[['h2','1. Purpose'],['p',''],['h2','2. Itinerary'],['ol',['','']],['h2','3. Travelers'],['p','']],
  'tpl.f_tripi':[['h2','1. Purpose'],['p',''],['h2','2. Itinerary (local time)'],['ol',['','']],['h2','3. Places and contacts'],['ul',['']],['h2','4. Travelers'],['p','']],
  'tpl.f_triprep':[['h2','1. Overview'],['p',''],['h2','2. Main activities'],['ol',['','']],['h2','3. Results and follow-up'],['p','']],
  'tpl.f_safety':[['h2','1. Summary (date, place, flight)'],['p',''],['h2','2. What happened'],['p',''],['h2','3. Probable cause'],['p',''],['h2','4. Suggested prevention'],['p','']],
  'tpl.f_hire':[['h2','1. Reason for hiring'],['p',''],['h2','2. Duties'],['ul',['']],['h2','3. Requirements'],['ul',['','']],['h2','4. Preferred'],['ul',['']]],
  'tpl.f_promo':[['h2','1. Purpose'],['p',''],['h2','2. Plan (media, period, audience)'],['ul',['','']],['h2','3. Expected effect (sales, load factor)'],['p','']]
}};
const tx=(k,...a)=>{const D=TX[SDL.lang]||TX.ko;let s=D[k]!=null?D[k]:TX.ko[k]!=null?TX.ko[k]:k;return a.length&&typeof s==='string'?s.replace(/\{(\d)\}/g,(m,i)=>a[i]):s;};
/* 기본 틀 → 덩어리 */
function sedTpl(tpl){const T=tx('tpl.'+tpl);if(!Array.isArray(T))return null;return {b:T.map(([t,x])=>t==='ol'||t==='ul'?{t,x:x.map(s=>s?[s]:[])}:t==='tbl'?{t,hd:1,x:x.map(r=>r.map(c=>c?[c]:[]))}:{t,x:x?[x]:[]})};}
/* 아이콘(선 그림, 16px) */
const SEDI={
  undo:'<path d="M4 7h7a4 4 0 0 1 0 8H8"/><path d="M7 4 4 7l3 3"/>',redo:'<path d="M12 7H5a4 4 0 0 0 0 8h3"/><path d="m9 4 3 3-3 3"/>',
  al:'<path d="M2 3h12M2 6.5h8M2 10h12M2 13.5h8"/>',ac:'<path d="M2 3h12M4 6.5h8M2 10h12M4 13.5h8"/>',ar:'<path d="M2 3h12M6 6.5h8M2 10h12M6 13.5h8"/>',aj:'<path d="M2 3h12M2 6.5h12M2 10h12M2 13.5h12"/>',
  ul:'<circle cx="3" cy="4" r=".9"/><circle cx="3" cy="8" r=".9"/><circle cx="3" cy="12" r=".9"/><path d="M6 4h8M6 8h8M6 12h8"/>',ol:'<path d="M2.5 2.8h1v3M2.3 9.2c.4-.6 1.8-.6 1.8.3 0 .8-1.8 1.4-1.8 2.2h1.9M6 4h8M6 8h8M6 12h8"/>',
  in:'<path d="M6 4h8M6 8h8M6 12h8M2 6l2 2-2 2"/>',out:'<path d="M6 4h8M6 8h8M6 12h8M4 6 2 8l2 2"/>',
  tbl:'<rect x="2" y="3" width="12" height="10" rx="1"/><path d="M2 6.5h12M2 10h12M6 3v10M10 3v10"/>',hr:'<path d="M2 8h12"/><path d="M2 4h5M2 12h9" opacity=".45"/>',
  clr:'<path d="M3 13h6M8.5 3 5 13M6.5 3h6"/><path d="m11 10 3 3M14 10l-3 3"/>',full:'<path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4"/>',hl:'<path d="m4 11 5.5-5.5 2 2L6 13H4z"/><path d="M2 15h12" stroke-width="2.2" stroke="#f5d547"/>'};
const sedIc=k=>`<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SEDI[k]}</svg>`;
const SEDC={R:'#c8281c',B:'#1d4ed8',G:'#177a55',O:'#c2410c',M:'#6b7280'};
const SED_B0={};   /* 3.57.0 양식별 본문 틀(양식 관리) — 편집기 키마다 기억, 「기본 문안 불러오기」가 씀 */
function sedHtml(k,val,label,opt){const o=opt||{},T0=(o.b0&&o.b0.b&&o.b0.b.length?o.b0:null)||(o.tpl&&sedTpl(o.tpl))||null;if(T0)SED_B0[k]=T0;else delete SED_B0[k];const v=val&&val.b&&val.b.length?val:T0||{b:[]},bt=(c,inner,t,x)=>`<button type="button" class="sedb" data-ec="${c}" title="${esc(t)}" aria-label="${esc(t)}"${x||''}>${inner}</button>`;
  return `<div class="sed" data-sed="${esc(k)}" data-mode="ed"><div class="sedbar" role="toolbar" aria-label="${esc(label)}">
    <div class="sedmode" role="tablist">${['ed','html','txt'].map(m=>`<button type="button" role="tab" data-em="${m}" aria-selected="${m==='ed'}">${tx('ed.mode.'+m)}</button>`).join('')}</div>
    <div class="sedg">${bt('undo',sedIc('undo'),tx('ed.undo'))}${bt('redo',sedIc('redo'),tx('ed.redo'))}</div>
    <div class="sedg sedtx">${bt('p',tx('ed.p'),tx('ed.p'))}${bt('h1','H1',tx('ed.h1'))}${bt('h2','H2',tx('ed.h2'))}${bt('h3','H3',tx('ed.h3'))}</div>
    <div class="sedg">${bt('bold','<b>B</b>',tx('ed.b'))}${bt('italic','<i>I</i>',tx('ed.i'))}${bt('underline','<u>U</u>',tx('ed.u'))}${bt('strikeThrough','<s>S</s>',tx('ed.s'))}${bt('zS','<small>'+tL('가','A')+'</small>',tx('ed.sm'))}${bt('zL','<span class="sedbig">'+tL('가','A')+'</span>',tx('ed.lg'))}</div>
    <div class="sedg sedcol">${bt('c0','<i class="sedsw" style="background:#17212d"></i>',tx('ed.c0'))}${Object.keys(SEDC).map(c=>bt('c'+c,`<i class="sedsw" style="background:${SEDC[c]}"></i>`,tx('ed.c'+c))).join('')}${bt('hl',sedIc('hl'),tx('ed.hl'))}${bt('hl0','<i class="sedsw sedsw0"></i>',tx('ed.hl0'))}${bt('clr',sedIc('clr'),tx('ed.clr'))}</div>
    <div class="sedg">${bt('al',sedIc('al'),tx('ed.al'))}${bt('ac',sedIc('ac'),tx('ed.ac'))}${bt('ar',sedIc('ar'),tx('ed.ar'))}${bt('aj',sedIc('aj'),tx('ed.aj'))}</div>
    <div class="sedg">${bt('ul',sedIc('ul'),tx('ed.ul'))}${bt('ol',sedIc('ol'),tx('ed.ol'))}${bt('in',sedIc('in'),tx('ed.in'))}${bt('out',sedIc('out'),tx('ed.out'))}</div>
    <div class="sedg">${bt('tbl',sedIc('tbl'),tx('ed.tbl'))}${bt('hr',sedIc('hr'),tx('ed.hr'))}${T0?bt('tpl',tx('ed.tpl'),tx('ed.tpl')):''}${bt('full',sedIc('full'),tx('ed.full'))}</div></div>
    <div class="sedtt" hidden><span class="msg">${tx('ed.t.lb')}</span>${['ra','rb','cl','cr','dr','dc','hd','del'].map(c=>`<button type="button" class="btn sm" data-et="${c}">${tx('ed.t.'+c)}</button>`).join('')}</div>
    <div class="sedpg"><div class="sedarea rqed wkdoc" contenteditable="true" data-k="${esc(k)}" role="textbox" aria-multiline="true" aria-label="${esc(label)}"${o.tpl?` data-tpl="${esc(o.tpl)}"`:''}>${v.b.length?wkRich(v):'<p><br></p>'}</div>
      <textarea class="sedsrc" hidden spellcheck="false" aria-label="${esc(label)}"></textarea><p class="msg sedhint" hidden></p></div>
    <div class="sedft"><span class="sedn"></span></div></div>`;}
/* ── 편집기 DOM → 덩어리 ── */
const sedRGB=(()=>{let cx=null;return s=>{if(!s)return '';try{cx=cx||document.createElement('canvas').getContext('2d');cx.fillStyle='#000001';cx.fillStyle=s;const v=cx.fillStyle;return v==='#000001'?'':v;}catch(e){return '';}};})();
function sedCol(s){const h=sedRGB(s);if(!/^#[0-9a-f]{6}$/i.test(h))return '';const n=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mx=Math.max(...n),mn=Math.min(...n);if(mx<70||mn>200||(mx-mn<24&&mx<120))return '';   // 검정 · 흰색 쪽은 기본색
  let best='',bd=1e9;for(const [k,c] of Object.entries(SEDC)){const m=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),d=m.reduce((a,x,i)=>a+(x-n[i])**2,0);if(d<bd){bd=d;best=k;}}return bd<160*160?best:'';}
function sedMk(n,top){let b='',c='',z='',y='';for(let x=n;x&&x!==top;x=x.parentNode){if(x.nodeType!==1)continue;const t=x.nodeName,st=x.style||{},cl=x.classList||{contains:()=>false},td=(st.textDecoration||st.textDecorationLine||'');
    if(t==='B'||t==='STRONG'||/^(bold|bolder|[6-9]00)$/.test(st.fontWeight||''))b+='b';if(t==='I'||t==='EM'||st.fontStyle==='italic')b+='i';if(t==='U'||td.includes('underline'))b+='u';if(t==='S'||t==='STRIKE'||t==='DEL'||td.includes('line-through'))b+='s';
    if(!y&&(t==='MARK'||cl.contains('rxY')||(st.backgroundColor&&!/transparent|rgba\(0, 0, 0, 0\)|^#?fff|rgb\(255, 255, 255\)|^white$/i.test(st.backgroundColor))))y='Y';
    if(!c){const cc=['R','B','G','O','M'].find(k=>cl.contains('rx'+k));c=cc||sedCol(st.color||(t==='FONT'?x.getAttribute('color'):''));}
    if(!z){if(cl.contains('rxL'))z='L';else if(cl.contains('rxS'))z='S';else if(t==='FONT'&&x.getAttribute('size')){const s=+x.getAttribute('size');z=s>=4?'L':s<=2?'S':'';}else if(st.fontSize){const f=st.fontSize;z=/x-large|xx-large|larger|^large$/.test(f)?'L':/x-small|^small$|smaller/.test(f)?'S':/px$/.test(f)?(parseFloat(f)>=17?'L':parseFloat(f)<=11?'S':''):/pt$/.test(f)?(parseFloat(f)>=13?'L':parseFloat(f)<=8.5?'S':''):'';}}}
  return [...new Set(b+c+z+y)].sort().join('');}
function sedRuns(node,top){const R=[];const walk=n=>{for(const c of n.childNodes){if(c.nodeType===3){if(c.nodeValue)R.push([c.nodeValue.replace(/\u00a0/g,' ').replace(/[\r\n\t]+/g,' '),sedMk(c,top)]);}else if(c.nodeName==='BR')R.push(['\n','']);else if(c.nodeType===1&&!/^(UL|OL|TABLE|HR|SCRIPT|STYLE|TEMPLATE|IMG|SVG|IFRAME|OBJECT|HEAD|META|LINK|TITLE)$/i.test(c.nodeName)&&!/^O:/i.test(c.nodeName))walk(c);}};walk(node);
  const M=[];for(const [s,m] of R){const l=M[M.length-1];if(l&&l[1]===m)l[0]+=s;else M.push([s,m]);}while(M.length&&/^\n+$/.test(M[M.length-1][0]))M.pop();if(M.length&&!M.some(([s])=>s.trim()))return [];return M.map(([s,m])=>m?[s,m]:s);}
function sedParse(box){const out=[];let para=null;const top=box,BLK=/^(UL|OL|TABLE|HR|H[1-6]|P|DIV|BLOCKQUOTE|PRE|SECTION|ARTICLE|HEADER|FOOTER|MAIN|CENTER|DL)$/;
  const alOf=c=>{const a=(c.style&&c.style.textAlign)||c.getAttribute&&c.getAttribute('align')||'',k=(c.className&&typeof c.className==='string'?c.className:'');return a==='center'||/\bal-c\b/.test(k)?'c':a==='right'||/\bal-r\b/.test(k)?'r':a==='justify'||/\bal-j\b/.test(k)?'j':'';};
  const indOf=(c,base)=>{const k=typeof c.className==='string'?c.className:'',m=k.match(/\bind([1-4])\b/);if(m)return +m[1];const px=parseFloat((c.style&&(c.style.marginLeft||c.style.paddingLeft))||'0')||0;return Math.min(4,base+(px>=20?Math.round(px/40)||1:0));};
  const flush=()=>{if(para){const x=sedRuns(para,top);if(x.length)out.push({t:'p',x});para=null;}};
  const list=(el,lv,I)=>{for(const c of el.children){if(c.nodeName==='LI'){const x=sedRuns(c,top);I.push({x,lv});for(const s of c.children)if(s.nodeName==='UL'||s.nodeName==='OL')list(s,Math.min(3,lv+1),I);}else if(c.nodeName==='UL'||c.nodeName==='OL')list(c,Math.min(3,lv+1),I);}};
  const walk=(b,ind)=>{for(const c of [...b.childNodes]){const t=c.nodeName;
    if(c.nodeType===1&&/^(P|DIV|BLOCKQUOTE|SECTION|ARTICLE|HEADER|FOOTER|MAIN|CENTER)$/.test(t)&&[...c.children].some(x=>BLK.test(x.nodeName))){flush();walk(c,t==='BLOCKQUOTE'?Math.min(4,ind+1):ind);continue;}
    if(c.nodeType===3||(c.nodeType===1&&!BLK.test(t)&&!/^(SCRIPT|STYLE|TEMPLATE|IMG|SVG|IFRAME|OBJECT|HEAD|META|LINK|TITLE|LI)$/i.test(t))){if(c.nodeType===3&&!c.nodeValue.trim()&&!para)continue;if(!para)para=document.createElement('div');para.appendChild(c.cloneNode(true));continue;}
    flush();if(c.nodeType!==1)continue;const A=alOf(c);
    if(/^(P|DIV|H4|H5|H6|BLOCKQUOTE|PRE|SECTION|ARTICLE|HEADER|FOOTER|MAIN|CENTER|DL)$/.test(t)){const x=sedRuns(c,top);if(!x.length)continue;const o={t:'p',x};if(A)o.al=A;const n=indOf(c,t==='BLOCKQUOTE'?Math.min(4,ind+1):ind);if(n)o.ind=n;out.push(o);}
    else if(/^H[1-3]$/.test(t)){const x=sedRuns(c,top);if(x.length)out.push(Object.assign({t:t.toLowerCase(),x},A?{al:A}:{}));}
    else if(t==='UL'||t==='OL'){const I=[];list(c,0,I);const it=I.filter(i=>i.x.length);if(it.length){const o={t:t.toLowerCase(),x:it.map(i=>i.x).slice(0,100)};const lv=it.map(i=>i.lv).slice(0,100);if(lv.some(n=>n))o.lv=lv;out.push(o);}}
    else if(t==='TABLE'){const rows=[...c.querySelectorAll('tr')].filter(tr=>tr.closest('table')===c).map(tr=>[...tr.children].filter(x=>/^T[DH]$/.test(x.nodeName)).map(x=>sedRuns(x,top)));const w=Math.min(12,Math.max(0,...rows.map(r=>r.length)));if(w)out.push(Object.assign({t:'tbl',x:rows.slice(0,60).map(r=>r.concat(Array(Math.max(0,w-r.length)).fill([])).slice(0,w))},c.querySelector('th')?{hd:1}:{}));}
    else if(t==='HR')out.push({t:'hr'});}};
  walk(box,0);flush();return out.slice(0,300);}
/* 바깥에서 부르는 값: 지금 보기가 HTML · 텍스트면 그것을 먼저 편집기로 옮김 */
function sedBlocks(ed){const w=ed&&ed.closest&&ed.closest('.sed');if(w&&w.dataset.mode!=='ed')sedSync(w);return {b:sedParse(ed)};}
function sedFromHtml(h){const d=new DOMParser().parseFromString('<body>'+String(h||'')+'</body>','text/html');return sedParse(d.body);}
/* 덩어리 ↔ 텍스트(마크다운 비슷한 글) */
function sedRunsTxt(x){return (x||[]).map(r=>typeof r==='string'?r:r[0]).join('').replace(/\n/g,' ');}
function sedToTxt(B){const L=[];for(const k of B){if(/^h[1-3]$/.test(k.t))L.push('#'.repeat(+k.t[1])+' '+sedRunsTxt(k.x));else if(k.t==='p')L.push('  '.repeat(k.ind||0)+sedRunsTxt(k.x));else if(k.t==='ul'||k.t==='ol'){const n=[0,0,0,0];k.x.forEach((it,i)=>{const lv=(k.lv||[])[i]||0;n[lv]++;for(let j=lv+1;j<4;j++)n[j]=0;L.push('  '.repeat(lv)+(k.t==='ol'?n[lv]+'. ':'- ')+sedRunsTxt(it));});}
    else if(k.t==='tbl')k.x.forEach((r,i)=>{L.push('| '+r.map(c=>sedRunsTxt(c).replace(/\|/g,'/')).join(' | ')+' |');if(i===0&&k.hd)L.push('|'+r.map(()=>' --- ').join('|')+'|');});else if(k.t==='hr')L.push('---');L.push('');}
  return L.join('\n').replace(/\n{3,}/g,'\n\n').trim();}
function sedFromTxt(s){const out=[],L=String(s||'').replace(/\r\n?/g,'\n').split('\n');let i=0;
  while(i<L.length){const l=L[i];if(!l.trim()){i++;continue;}let m;
    if((m=l.match(/^(#{1,3})\s+(.*)$/))){out.push({t:'h'+m[1].length,x:m[2]?[m[2]]:[]});i++;continue;}
    if(/^\s*(-{3,}|\*{3,})\s*$/.test(l)){out.push({t:'hr'});i++;continue;}
    if(/^\s*\|/.test(l)){const rows=[];let hd=0;while(i<L.length&&/^\s*\|/.test(L[i])){const c=L[i].trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim());if(c.every(x=>/^:?-{2,}:?$/.test(x))){if(rows.length===1)hd=1;}else rows.push(c);i++;}const w=Math.min(12,Math.max(...rows.map(r=>r.length)));if(w)out.push(Object.assign({t:'tbl',x:rows.slice(0,60).map(r=>r.concat(Array(w).fill('')).slice(0,w).map(c=>c?[c]:[]))},hd?{hd:1}:{}));continue;}
    const li=x=>x.match(/^( *)(?:([-*•·])|(\d+)[.)])\s+(.*)$/);if(li(l)){const t=li(l)[2]?'ul':'ol',X=[],lv=[];while(i<L.length&&li(L[i])&&((li(L[i])[2]?'ul':'ol')===t||li(L[i])[1].length>0)){const q=li(L[i]);X.push(q[4]?[q[4]]:[]);lv.push(Math.min(3,Math.floor(q[1].length/2)));i++;}out.push(Object.assign({t,x:X},lv.some(n=>n)?{lv}:{}));continue;}
    const ind=Math.min(4,Math.floor((l.match(/^ */)[0].length)/2));out.push(Object.assign({t:'p',x:[l.trim()]},ind?{ind}:{}));i++;}
  return out.slice(0,300);}
const sedPretty=B=>B.map(k=>wkRich({b:[k]})).join('\n');
/* 보기 바꾸기 */
function sedSync(w){const ed=w.querySelector('.sedarea'),src=w.querySelector('.sedsrc'),m=w.dataset.mode;if(m==='ed')return;const B=m==='html'?sedFromHtml(src.value):sedFromTxt(src.value);ed.innerHTML=B.length?wkRich({b:B}):'<p><br></p>';}
function sedMode(w,m){if(w.dataset.mode===m)return;sedSync(w);const ed=w.querySelector('.sedarea'),src=w.querySelector('.sedsrc'),hint=w.querySelector('.sedhint'),B=sedParse(ed);w.dataset.mode=m;
  w.querySelectorAll('[data-em]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.em===m)));ed.hidden=m!=='ed';src.hidden=m==='ed';hint.hidden=m==='ed';
  w.querySelectorAll('.sedbar .sedg').forEach(g=>g.classList.toggle('off',m!=='ed'&&!g.querySelector('[data-ec="full"]')));
  if(m!=='ed'){src.value=m==='html'?sedPretty(B):sedToTxt(B);hint.textContent=tx(m==='html'?'ed.htmlHint':'ed.txtHint');src.style.height=Math.max(260,Math.min(900,ed.offsetHeight||300))+'px';src.focus();}else ed.focus();sedCount(w);}
function sedCount(w){const n=w.querySelector('.sedn');if(!n)return;const m=w.dataset.mode,c=m==='ed'?(w.querySelector('.sedarea').innerText||'').replace(/\s+/g,' ').trim().length:w.querySelector('.sedsrc').value.length;n.textContent=tx('ed.n',c.toLocaleString());n.classList.toggle('err',c>40000);n.title=c>40000?tx('ed.max'):'';}
/* 지금 선택이 있는 덩어리(문단 · 칸) */
function sedSel(ed){const s=getSelection();if(!s.rangeCount)return null;let n=s.anchorNode;if(!n||!ed.contains(n))return null;return n.nodeType===1?n:n.parentNode;}
const sedBlk=(ed,n)=>{for(let x=n;x&&x!==ed;x=x.parentNode)if(x.nodeType===1&&/^(P|DIV|H[1-6]|LI|TD|TH|BLOCKQUOTE)$/.test(x.nodeName))return x;return null;};
function sedCmd(w,c){const ed=w.querySelector('.sedarea');if(c==='full'){const on=!w.classList.contains('full');w.classList.toggle('full',on);document.body.classList.toggle('sedfull',on);const b=w.querySelector('[data-ec="full"]');const lb=tx(on?'ed.full0':'ed.full');b.title=lb;b.setAttribute('aria-label',lb);return;}
  if(w.dataset.mode!=='ed')return;ed.focus();const ex=(a,v)=>document.execCommand(a,false,v);
  if(c==='undo'||c==='redo'||c==='bold'||c==='italic'||c==='underline'||c==='strikeThrough')ex(c);
  else if(c==='p'||c==='h1'||c==='h2'||c==='h3')ex('formatBlock',c);
  else if(c==='zS'||c==='zL'){ex('styleWithCSS',false);const cur=sedSel(ed),on=cur&&cur.closest&&cur.closest(c==='zL'?'.rxL,font[size="5"]':'.rxS,font[size="2"]');ex('fontSize',on?'3':c==='zL'?'5':'2');}
  else if(c==='c0'||/^c[RBGOM]$/.test(c)){ex('styleWithCSS',true);ex('foreColor',c==='c0'?'#17212d':SEDC[c[1]]);ex('styleWithCSS',false);}
  else if(c==='hl'||c==='hl0'){ex('styleWithCSS',true);ex('hiliteColor',c==='hl'?'#fff1a6':'transparent');ex('styleWithCSS',false);}
  else if(c==='clr'){ex('removeFormat');ex('styleWithCSS',true);ex('hiliteColor','transparent');ex('styleWithCSS',false);}
  else if(c==='al'||c==='ac'||c==='ar'||c==='aj')ex({al:'justifyLeft',ac:'justifyCenter',ar:'justifyRight',aj:'justifyFull'}[c]);
  else if(c==='ul')ex('insertUnorderedList');else if(c==='ol')ex('insertOrderedList');
  else if(c==='in'||c==='out'){const b=sedBlk(ed,sedSel(ed));if(b&&b.nodeName==='LI'){ex(c==='in'?'indent':'outdent');}else if(b&&/^(P|DIV)$/.test(b.nodeName)){const m=(b.className.match(/\bind([1-4])\b/)||[0,0])[1]*1,n=Math.max(0,Math.min(4,m+(c==='in'?1:-1)));b.classList.remove('ind1','ind2','ind3','ind4');if(n)b.classList.add('ind'+n);b.style.marginLeft='';}}
  else if(c==='hr')ex('insertHorizontalRule');
  else if(c==='tbl')ex('insertHTML',SDL.lang==='en'?'<table><tr><th>Item</th><th>Details</th><th>Note</th></tr><tr><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td></tr></table><p><br></p>':'<table><tr><th>구분</th><th>내용</th><th>비고</th></tr><tr><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td></tr></table><p><br></p>');
  else if(c==='tpl'){const T=SED_B0[ed.dataset.k]||sedTpl(ed.dataset.tpl||'');if(!T)return;const put=()=>{ed.innerHTML=wkRich(T);sedCount(w);ed.dispatchEvent(new Event('input',{bubbles:true}));};if(!sedParse(ed).length)put();else ask(SDL.lang==='en'?'Replace the body with the template? What you wrote will be removed.':'기본 문안을 불러오시겠습니까? 작성 중인 본문은 대체됩니다.').then(ok=>{if(ok)put();});return;}
  sedCount(w);sedTblBar(w);ed.dispatchEvent(new Event('input',{bubbles:true}));}
/* 표 다루기 */
function sedTbl(w,c){const ed=w.querySelector('.sedarea'),cell=(sedSel(ed)||{}).closest&&sedSel(ed).closest('td,th');if(!cell||!ed.contains(cell))return;const tb=cell.closest('table'),tr=cell.parentNode,ci=[...tr.children].indexOf(cell),rows=[...tb.querySelectorAll('tr')].filter(r=>r.closest('table')===tb),W=Math.max(...rows.map(r=>r.children.length));
  const mk=(tag)=>{const x=document.createElement(tag);x.innerHTML='<br>';return x;};
  if(c==='ra'||c==='rb'){if(rows.length>=60){noticeMsg(tx('ed.tblMax'),1);return;}const n=document.createElement('tr');for(let i=0;i<W;i++)n.appendChild(mk('td'));tr.parentNode.insertBefore(n,c==='ra'?tr:tr.nextSibling);}
  else if(c==='cl'||c==='cr'){if(W>=12){noticeMsg(tx('ed.tblMax'),1);return;}rows.forEach(r=>{const ref=r.children[ci],x=mk(r.children[0]&&r.children[0].nodeName==='TH'&&r===rows[0]?'th':'td');r.insertBefore(x,ref?(c==='cl'?ref:ref.nextSibling):null);});}
  else if(c==='dr'){if(rows.length<=1)tb.remove();else tr.remove();}
  else if(c==='dc'){if(W<=1)tb.remove();else rows.forEach(r=>{const x=r.children[ci];if(x)x.remove();});}
  else if(c==='hd'){const f=rows[0],on=f.children[0]&&f.children[0].nodeName==='TH';[...f.children].forEach(x=>{const y=document.createElement(on?'td':'th');y.innerHTML=x.innerHTML;x.replaceWith(y);});}
  else if(c==='del')tb.remove();
  sedCount(w);sedTblBar(w);ed.dispatchEvent(new Event('input',{bubbles:true}));}
function sedTblBar(w){const ed=w.querySelector('.sedarea'),n=sedSel(ed),bar=w.querySelector('.sedtt');if(bar)bar.hidden=!(w.dataset.mode==='ed'&&n&&n.closest&&n.closest('td,th')&&ed.contains(n.closest('td,th')));}
document.addEventListener('mousedown',e=>{if(e.target.closest('.sed [data-ec],.sed [data-et]'))e.preventDefault();});   // 단추를 눌러도 편집기 선택이 풀리지 않게
document.addEventListener('click',e=>{const b=e.target.closest('.sed [data-ec],.sed [data-et],.sed [data-em]');if(!b)return;e.preventDefault();const w=b.closest('.sed');
  if(b.dataset.em)sedMode(w,b.dataset.em);else if(b.dataset.et)sedTbl(w,b.dataset.et);else sedCmd(w,b.dataset.ec);});
document.addEventListener('selectionchange',()=>{const s=getSelection(),n=s&&s.anchorNode,w=n&&(n.nodeType===1?n:n.parentNode).closest&&(n.nodeType===1?n:n.parentNode).closest('.sed');if(w)sedTblBar(w);});
document.addEventListener('input',e=>{const w=e.target.closest&&e.target.closest('.sed');if(w){clearTimeout(w._tc);w._tc=setTimeout(()=>sedCount(w),250);}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const w=document.querySelector('.sed.full');if(w){e.preventDefault();sedCmd(w,'full');}}
  const ed=e.target.closest&&e.target.closest('.sedarea');if(!ed)return;if(e.key==='Tab'){const b=sedBlk(ed,sedSel(ed));if(b&&b.nodeName==='LI'){e.preventDefault();document.execCommand(e.shiftKey?'outdent':'indent');}}});
/* 붙여 넣기: HTML이면 정해진 덩어리로 변경해 살림(워드 · 한글 · 웹), 아니면 글만 */
document.addEventListener('paste',e=>{const ed=e.target.closest&&e.target.closest('.sedarea');if(!ed)return;e.preventDefault();const cd=e.clipboardData||window.clipboardData,h=cd.getData('text/html'),t=cd.getData('text/plain');
  if(h&&h.length<400000){const B=sedFromHtml(h.replace(/<!--[\s\S]*?-->/g,''));if(B.length){if(B.length===1&&B[0].t==='p'&&!B[0].ind&&!B[0].al)document.execCommand('insertHTML',false,wkRuns(B[0].x));else document.execCommand('insertHTML',false,wkRich({b:B}));return;}}
  document.execCommand('insertText',false,t||'');});
window.__sed={sedHtml,sedBlocks,sedParse,sedFromHtml,sedFromTxt,sedToTxt,sedMode,sedTpl,tx,SDL};   // 시험용
