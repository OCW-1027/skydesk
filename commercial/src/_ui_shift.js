/* ═════════ 근무표(시프트) — 3.25.0 ═════════
   운송 등 교대 근무자의 월 근무표를 엑셀 대신 시스템에서 작성 · 점검 · 관리.
   자료는 DB.sft(기록마다 u · by, 팀 공유): set|규칙 세트 · pat|근무 패턴 · emp|직원 · req|월|직원 요청 · ros|월|지점 근무표 · need|지점 필요 인원 · cfg
   법 기준은 프리셋(한국 · 일본) 기본값이며 회사 취업규칙 값으로 수정해 씀. 금액은 법정 최소 기준 추정. */
const SF={ym:'',stn:'',dept:'',tab:'ros',mode:'w',sel:[],anchor:null,drag:0,undo:[],clip:null,vf:'all',fc:'',rq:'O',rqc:''};
const SF_KIND={W:'근무',T:'교육(근무)',S:'대기(근무)',O:'휴무',H:'공휴 휴무',L:'연차(유급)',X:'결근 · 무급'};
const SF_WORK=k=>k==='W'||k==='T'||k==='S';
const SF_SK=['감독','발권','위험물','램프','운항관리사','영어','일본어','한국어','중국어'];
const SF_DEPT=['카운터','게이트 · 도착','램프 · 수하물','운항통제','사무'];
/* 3.212.0 운항관리사 근무 기준: 항공안전법 시행규칙 제128조의2 · 운항기술기준 8.4.9.3(국토교통부고시 제2026-650호) — 연속 24시간 중 근무 10시간 이하 · 연속 7일마다 연속 24시간 휴식 · 근무 직전 8시간 휴식.
   휴게시간(근로기준법 제54조)은 근무시간에서 뺌(같은 고시 8.4.9.3 가.2)). 휴게 시작을 모르면 그 근무가 24시간 안에 모두 들어올 때만 뺌.
   g(날) → 근무 {s,e(절대 분), b 휴게 분, q 휴게 시작(절대 분) 또는 null} · null 휴무 · undefined 미입력. 미입력이 있으면 7일 휴식은 판단하지 않음 */
const SF_DSP='운항관리사',SF_DSP_REST=480,SF_DSP_OFF=1440;
function sfDspBad(g,n,max){const q=g(n),out=[];if(!q)return out;const ov=(a,b,x,y)=>Math.max(0,Math.min(b,y)-Math.max(a,x));
  {const P=[q];for(let k=1;k<=2;k++){const p=g(n-k);if(p)P.push(p);}let m=0;
    const wk=(p,a)=>{const z=a+1440,w=ov(p.s,p.e,a,z);return !w||!p.b?w:p.q!=null?w-ov(p.q,p.q+p.b,a,z):p.s>=a&&p.e<=z?w-p.b:w;};
    const win=a=>{if(wk(q,a)<=0)return;let t=0;for(const p of P)t+=wk(p,a);if(t>m)m=t;};
    for(const p of P){win(p.s);win(p.e-1440);if(p.b&&p.q!=null){win(p.q+p.b);win(p.q-1440);}}if(m>max)out.push(['day',m]);}
  for(let k=1;k<=2;k++){const p=g(n-k);if(p===undefined)break;if(p){const gap=q.s-p.e;if(gap>=0&&gap<SF_DSP_REST)out.push(['rest',gap]);break;}}
  {const a=q.e-10080;let t=a,best=0,known=1;for(let k=8;k>=1;k--){const p=g(n-k);if(p===undefined){if(k===8)continue;known=0;break;}if(!p||p.e<=a)continue;if(p.s>t)best=Math.max(best,p.s-t);t=Math.max(t,p.e);}best=Math.max(best,q.s-t);if(known&&best<SF_DSP_OFF)out.push(['week',Math.max(best,0)]);}   // 그 근무가 끝나는 시각까지의 7일(168시간)
  return out;}
const sfDspMsg=(x,max)=>x[0]==='day'?tL(`운항관리사: 연속 24시간 중 근무 ${sfH(x[1])}시간(기준 ${sfH(max)}시간 이하)`,`Flight dispatcher: ${sfH(x[1])} h on duty within 24 h (max ${sfH(max)} h)`):x[0]==='rest'?tL(`운항관리사: 근무 직전 휴식 ${sfH(x[1])}시간(기준 8시간 이상)`,`Flight dispatcher: ${sfH(x[1])} h rest before duty (min 8 h)`):tL(`운항관리사: 연속 7일 안에 연속 24시간 휴식이 없음(최장 ${sfH(x[1])}시간)`,`Flight dispatcher: no continuous 24 h rest within 7 days (longest ${sfH(x[1])} h)`);
// 규칙 목록: t = c(계산 기준 숫자) · g(켜기/끄기) · k(점검: 막음 B / 경고 W / 끔 O + 기준값)
const SF_RULES=[
  {g:'계산 기준',k:'dstd',t:'c',n:'1일 소정 근로시간',u:'시간',kr:8,jp:8,d:'이 시간을 넘는 근무는 연장(시간외)으로 계산'},
  {g:'계산 기준',k:'wstd',t:'c',n:'1주 법정 근로시간',u:'시간',kr:40,jp:40,d:'한 주 합계가 이 시간을 넘으면 넘는 만큼 연장(일 단위 연장분 제외)'},
  {g:'계산 기준',k:'wkS',t:'c',n:'한 주 시작 요일',u:'1=월 … 7=일',kr:1,jp:7,d:'주 단위 계산 · 주휴 점검의 기준(일본은 취업규칙에 정함이 없으면 일요일 시작)'},
  {g:'계산 기준',k:'nS',t:'c',n:'야간 시작',u:'시',kr:22,jp:22,d:'한국 22–06시 · 일본 22–05시'},
  {g:'계산 기준',k:'nE',t:'c',n:'야간 끝',u:'시',kr:6,jp:5,d:''},
  {g:'계산 기준',k:'eH',t:'c',n:'이른 근무 기준',u:'시 이전 시작',kr:6,jp:6,d:'시작이 이 시각보다 이르면 이른 근무로 분류'},
  {g:'계산 기준',k:'flex',t:'g',n:'변형 · 탄력적 근로시간제(월 평균)',kr:0,jp:0,d:'켜면 일 · 주 대신 「월 합계 − 주 법정 × 일수 ÷ 7」을 연장으로 계산(한국 탄력적 근로시간제 · 일본 1개월 단위 변형)'},
  {g:'계산 기준',k:'lhd',t:'c',n:'법정휴일(주휴일) 요일',u:'0=지정 안 함 · 1=월 … 7=일',kr:0,jp:0,d:'취업규칙에 정한 법정휴일 요일. 정하면 그 요일 근무는 다른 날 쉬어도 휴일근로(일본 35% · 한국 주휴일 50%). 0이면 「휴일 없이 7일 근무한 주의 마지막 날」로 추정하고 금액에 「추정」 표시. 사전에 휴일을 변경한(振替) 날은 아직 따로 입력하지 않음'},
  {g:'계산 기준',k:'holPub',t:'g',n:'공휴일(祝日) 근무를 휴일근로로 계산',kr:1,jp:0,d:'한국: 5인 이상 사업장은 관공서 공휴일이 유급휴일 / 일본: 祝日는 법정휴일이 아님(회사가 정하면 켬)'},
  {g:'계산 기준',k:'small',t:'g',n:'5인 미만 사업장(한국)',kr:0,jp:0,d:'한국 상시 5인 미만: 연장 · 야간 · 휴일 가산과 법정 주 52시간 점검(근로기준법 제50 · 53 · 56조)을 적용하지 않음. 휴게 · 주휴일 점검은 그대로. 회사 상한은 「주 최대 근로(회사 기준)」로'},
  {g:'가산율',k:'rOT',t:'c',n:'연장(시간외) 가산',u:'%',kr:50,jp:25,d:''},
  {g:'가산율',k:'rOT60',t:'c',n:'월 60시간 넘는 시간외 가산',u:'%',kr:50,jp:50,d:'일본: 월 60시간 초과분 50%(2023-04부터 중소기업 포함). 한국은 연장과 같게'},
  {g:'가산율',k:'rN',t:'c',n:'야간 가산',u:'%',kr:50,jp:25,d:''},
  {g:'가산율',k:'rH',t:'c',n:'휴일근로 가산(8시간까지)',u:'%',kr:50,jp:35,d:''},
  {g:'가산율',k:'rH8',t:'c',n:'휴일근로 가산(8시간 넘는 부분)',u:'%',kr:100,jp:35,d:'한국 휴일 8시간 초과 100%'},
  {g:'법정 점검',k:'brk',t:'k',n:'휴게 시간',kr:['B',0],jp:['B',0],d:'한국: 4시간 30분 · 8시간 1시간 / 일본: 6시간 넘으면 45분 · 8시간 넘으면 60분'},
  {g:'법정 점검',k:'rest',t:'k',n:'주 1회 이상 휴일',u:'일 / 주',kr:['B',1],jp:['B',1],d:'한 주(시작 요일 기준)에 휴무 · 공휴 휴무가 이 일수 이상. 휴일 없이 7일 근무한 주의 마지막 날은 휴일근로로 계산'},
  {g:'법정 점검',k:'wk52',t:'k',n:'주 최대 근로(휴일근로 포함)',u:'시간',kr:['B',52],jp:['O',52],d:'한국 주 40 + 연장 12 = 52시간'},
  {g:'법정 점검',k:'mOT',t:'k',n:'월 시간외 상한',u:'시간',kr:['O',45],jp:['W',45],d:'일본 36協定 원칙 월 45시간(특별조항 시 넘을 수 있음)'},
  {g:'법정 점검',k:'mOTH',t:'k',n:'월 시간외 + 휴일근로 상한(미만)',u:'시간',kr:['O',100],jp:['B',100],d:'일본 특별조항이 있어도 단월 100시간 미만'},
  {g:'법정 점검',k:'dsp',t:'k',n:'운항관리사 근무 기준',u:'시간 / 24시간',kr:['B',10],jp:['O',10],d:'자격 「운항관리사」를 선택한 직원에게만 적용. 항공안전법 시행규칙 제128조의2 · 운항기술기준 8.4.9.3 — 연속 24시간 중 근무 10시간 이하(휴게시간 제외) · 연속 7일마다 연속 24시간 휴식 · 근무 직전 8시간 휴식'},
  {g:'회사 기준',k:'dMax',t:'k',n:'1일 최대 근로',u:'시간',kr:['W',12],jp:['W',12],d:''},
  {g:'회사 기준',k:'consec',t:'k',n:'연속 근무일 상한',u:'일',kr:['W',6],jp:['W',6],d:'일본 개정 논의: 연속 13일 상한(2026-09 기준 법안 미제출)'},
  {g:'회사 기준',k:'wkCo',t:'k',n:'주 최대 근로(회사 기준)',u:'시간',kr:['O',52],jp:['O',52],d:'법정 주 최대(위)와 별도로 회사가 정한 상한. 한국 5인 미만은 법정 52시간 점검이 적용되지 않으므로 회사 기준으로 관리할 때 켬'},
  {g:'회사 기준',k:'intv',t:'k',n:'근무 간격(퇴근 → 다음 출근) 최소',u:'시간',kr:['W',11],jp:['W',11],d:'한국은 법정 없음 · 일본 개정 논의 11시간'},
  {g:'회사 기준',k:'offM',t:'k',n:'월 최소 휴무일',u:'일',kr:['W',8],jp:['W',8],d:'휴무 · 공휴 휴무 합계(연차 제외)'},
  {g:'회사 기준',k:'wkndM',t:'k',n:'월 최소 주말(토 · 일) 휴무',u:'일',kr:['O',2],jp:['O',2],d:''},
  {g:'회사 기준',k:'ctr',t:'k',n:'계약 근로시간과의 차이',u:'± 시간',kr:['W',8],jp:['W',8],d:'월 근무 + 연차 시간이 「주 계약시간 × 일수 ÷ 7」과 이만큼 넘게 다르면'},
  {g:'회사 기준',k:'al',t:'k',n:'연차 잔여 초과',kr:['W',0],jp:['W',0],d:'이번 달 연차가 직원의 연차 잔여보다 많으면'},
  {g:'운송 조건',k:'sup',t:'k',n:'근무 시간대마다 감독자 1명 이상',kr:['W',0],jp:['W',0],d:'근무자가 있는 30분 칸마다 자격 「감독」 직원이 있는지'},
  {g:'운송 조건',k:'need',t:'k',n:'필요 인원 미달',kr:['W',0],jp:['W',0],d:'「필요 인원」 표의 시간대별 인원보다 적으면'},
  {g:'운송 조건',k:'staff',t:'k',n:'야간 · 이른 근무 불가 직원 배치',kr:['B',0],jp:['B',0],d:'직원 정보의 「야간 가능」 · 「이른 출근 가능」'},
  {g:'운송 조건',k:'skill',t:'k',n:'근무조 필요 자격 없음',kr:['W',0],jp:['W',0],d:'근무 패턴에 넣은 필요 자격'},
  {g:'운송 조건',k:'skx',t:'k',n:'자격 · 출입증 만료 후 배치',u:'일 전 알림',kr:['B',30],jp:['B',30],d:'직원 정보의 「만료일」이 지난 후, 그 자격이 필요한 근무조(출입증은 모든 근무)에 넣으면. 숫자는 만료 며칠 전부터 홈 · 정기 업무에 알릴지'},
  {g:'운송 조건',k:'nNext',t:'k',n:'야간 근무 다음 날 오전 근무',kr:['W',0],jp:['W',0],d:'야간 근무 다음 날은 휴무 또는 12시 이후 시작만'},
  {g:'운송 조건',k:'eCon',t:'k',n:'이른 근무 연속 상한',u:'일',kr:['W',3],jp:['W',3],d:''},
  {g:'운송 조건',k:'nCon',t:'k',n:'야간 근무 연속 상한',u:'일',kr:['W',3],jp:['W',3],d:''},
  {g:'요청',k:'must',t:'k',n:'필수 요청 미반영',kr:['W',0],jp:['W',0],d:'필수 휴무 · 필수 연차인데 근무가 들어간 칸'},
  {g:'요청',k:'pref',t:'k',n:'희망 요청 미반영',kr:['O',0],jp:['O',0],d:'희망 휴무 · 희망 근무조와 다른 칸'}];
const SF_HOL={KR:'2026-12-25,2027-01-01,2027-02-06,2027-02-07,2027-02-08,2027-02-09,2027-03-01,2027-05-01,2027-05-03,2027-05-05,2027-05-13,2027-06-06,2027-07-17,2027-07-19,2027-08-15,2027-08-16,2027-09-14,2027-09-15,2027-09-16,2027-10-03,2027-10-04,2027-10-09,2027-10-11,2027-12-25,2027-12-27',
  JP:'2027-01-01,2027-01-11,2027-02-11,2027-02-23,2027-03-21,2027-03-22,2027-04-29,2027-05-03,2027-05-04,2027-05-05,2027-07-19,2027-08-11,2027-09-20,2027-09-23,2027-10-11,2027-11-03,2027-11-23'};
const SF_PAT0=[ // 예시 근무 패턴(운송)
  ['E1','이른 카운터','카운터','W','05:00','14:00',60,'09:00','','#dbeafe'],['E2','오전 카운터','카운터','W','06:00','15:00',60,'10:30','','#bfdbfe'],
  ['D1','주간','카운터','W','09:00','18:00',60,'12:00','','#e0f2fe'],['L1','오후 카운터','카운터','W','13:00','22:00',60,'17:00','','#fef3c7'],
  ['G1','게이트 · 도착','게이트 · 도착','W','10:00','19:00',60,'13:30','','#dcfce7'],['L2','늦은 게이트','게이트 · 도착','W','15:00','24:00',60,'20:30','','#fde68a'],
  ['R1','램프 오전','램프 · 수하물','W','05:30','14:30',60,'10:00','램프','#e9d5ff'],['R2','램프 오후','램프 · 수하물','W','14:00','23:00',60,'18:00','램프','#f5d0fe'],
  ['N1','야간','램프 · 수하물','W','21:00','06:00',60,'01:00','','#c7d2fe'],['S1','감독 오전','카운터','W','05:00','14:00',60,'12:30','감독','#fecaca'],
  ['S2','감독 낮','카운터','W','12:00','21:00',60,'15:30','감독','#fed7aa'],['S3','감독 늦은','카운터','W','15:00','24:00',60,'18:30','감독','#fdba74'],['T1','교육','사무','T','09:00','18:00',60,'12:00','','#f1f5f9'],
  ['휴','휴무','','O','','',0,'','','#ffffff'],['공','공휴 휴무','','H','','',0,'','','#fff1f2'],['연','연차','','L','','',0,'','','#ecfccb'],['결','결근 · 무급','','X','','',0,'','','#e5e7eb']];

/* ── 자료 ── */
function sfDB(){plnInit();return DB.sft;}
const sfRec=k=>{const r=sfDB()[k];return r&&!r.del?r:null;};
const sfAll=p=>Object.keys(sfDB()).filter(k=>k.startsWith(p)).map(k=>DB.sft[k]).filter(r=>r&&!r.del);
function sfPut(k,r){planSave('sft',k,r);dirty();}
const sfHM=s=>{const m=/^(\d{1,2}):?(\d{2})$/.exec(String(s||'').trim());return m?(+m[1])*60+(+m[2]):null;};
const sfT=m=>m==null?'':pad(Math.floor(m/60)%24===0&&m>=1440?24:Math.floor(m/60))+':'+pad(m%60);
const sfH=m=>{m=Math.round(m||0);if(!m)return '0';const h=m/60;return (Math.round(h*10)/10).toString();};
const sfDays=ym=>{const a=dnum(ym+'-01'),[y,m]=ym.split('-').map(Number),b=dnum((m===12?y+1:y)+'-'+pad(m===12?1:m+1)+'-01');return b-a;};
const sfYmOf=n=>dstr(n).slice(0,7);
const sfAddYm=(ym,k)=>{let [y,m]=ym.split('-').map(Number);m+=k;while(m>12){m-=12;y++;}while(m<1){m+=12;y--;}return y+'-'+pad(m);};
function sfCountry(stn){const s=DB.stn[stn]||{};if(s.kr)return 'KR';if(/Tokyo/.test(s.z||''))return 'JP';return 'KR';}
function sfSetDefault(base){const r={};for(const x of SF_RULES){const v=base==='JP'?x.jp:x.kr;r[x.k]=x.t==='k'?{m:v[0],v:v[1]}:{v};}return {id:base,nm:base==='JP'?'일본 기본(労働基準法)':'한국 기본(근로기준법)',base,r,hol:SF_HOL[base]};}
function sfSets(){const o={KR:sfRec('set|KR')||sfSetDefault('KR'),JP:sfRec('set|JP')||sfSetDefault('JP')};for(const r of sfAll('set|'))o[r.id]=r;return o;}
function sfSetOf(stn){const c=sfRec('cfg'),id=c&&c.stnSet&&c.stnSet[stn];const S=sfSets();return S[id]||S[sfCountry(stn)];}
function sfRule(S,k){const x=S.r[k],def=SF_RULES.find(q=>q.k===k);if(x)return x;const v=S.base==='JP'?def.jp:def.kr;return def.t==='k'?{m:v[0],v:v[1]}:{v};}
const sfRv=(S,k)=>+sfRule(S,k).v||0;
function sfPats(){const o={},B={};for(const a of SF_PAT0)B[a[0]]=a[7];for(const r of sfAll('pat|'))o[r.c]=r.smp&&!r.bs&&B[r.c]?Object.assign({},r,{bs:B[r.c]}):r;return o;}   // 3.26.3 전 예시 패턴은 휴게 시작이 비어 있어 예시값으로 채워 읽음
function sfPatCalc(p,S){if(!p||!SF_WORK(p.k)){return {w:p&&p.k==='L'?sfRv(S,'dstd')*60:0,span:0,night:0,s:null,e:null,x:0};}
  const s=sfHM(p.s),e0=sfHM(p.e);if(s==null||e0==null)return {w:0,span:0,night:0,s:null,e:null,x:0};let e=e0;if(e<=s)e+=1440;const span=e-s,b=Math.min(+p.b||0,span),w=span-b;
  const nS=sfRv(S,'nS')*60,nE=sfRv(S,'nE')*60,iv=[];for(let d=-1;d<=1;d++){iv.push([d*1440+nS,d*1440+1440+nE]);}   // 야간 구간(전날 · 당일 · 다음 날)
  const ov=(a,b)=>iv.reduce((t,[x,y])=>t+Math.max(0,Math.min(b,y)-Math.max(a,x)),0);let night=ov(s,e);
  const bs=sfHM(p.bs);let bq=null;if(b&&bs!=null){let q=bs;if(q<s)q+=1440;if(q+b<=e)bq=q;}
  if(b){if(bq!=null)night-=ov(bq,bq+b);else night=night*(w/span);}
  return {w,span,night:Math.max(0,Math.round(night)),s,e,x:e>1440?1:0,b,bq,bu:b>0&&bs==null?1:0,bi:b>0&&bs!=null&&bq==null?1:0};}   // bu 휴게 시작 미입력 · bi 휴게 시작이 근무 시간 밖(오입력)
/* 30분 칸(근무 시작일 기준 분 m ~ m+30)에 실제로 일하는 중인지: 출근 ~ 퇴근 안이고 휴게(휴게 시작 ~ +휴게 분)와 겹치지 않음.
   휴게 시작이 비어 있으면 휴게 위치를 모르므로 전 구간을 인원으로 계산하고(bu) 화면에 「휴게 시작 미입력」으로 알림(빌드 3.26.3) */
const sfAt=(x,m)=>m>=x.s&&m+30<=x.e&&!(x.bq!=null&&m<x.bq+x.b&&m+30>x.bq);
function sfBrkNeed(w,S){if(S.base==='JP')return w>480?60:w>360?45:0;return w>=480?60:w>=240?30:0;}
function sfEmps(stn,dept){return sfAll('emp|').filter(e=>(!stn||e.stn===stn)&&(!dept||e.dept===dept)).sort((a,b)=>(SF_DEPT.indexOf(a.dept)-SF_DEPT.indexOf(b.dept))||(b.sk||[]).includes('감독')-(a.sk||[]).includes('감독')||String(a.no||'').localeCompare(String(b.no||''))||a.nm.localeCompare(b.nm));}
function sfRos(ym,stn){return sfRec('ros|'+ym+'|'+stn)||{a:{},lk:{}};}
function sfCode(e,n){const ym=sfYmOf(n),R=sfRos(ym,e.stn),a=R.a&&R.a[e.id];return a?a[String(n-dnum(ym+'-01')+1)]||'':'';}
function sfReq(ym,eid){return (sfRec('req|'+ym+'|'+eid)||{}).d||{};}
function sfHolSet(S){return new Set(String(S.hol||'').split(/[\s,]+/).filter(Boolean));}
function sfNeed(stn){return (sfRec('need|'+stn)||{}).h||{};}

/* ── 계산 · 점검 ── */
// 한 직원의 월 집계와 위반 목록. n0 = 월 첫날 dnum, N = 일수
function sfEval(e,ym,S,P,hol){const n0=dnum(ym+'-01'),N=sfDays(ym),out={v:[],day:{},tot:{wd:0,off:0,leave:0,w:0,ot:0,ot60:0,night:0,hw:0,hw8:0,hwx:0,early:0,nightN:0,wknd:0,pay:0}};
  const R=k=>sfRule(S,k),on=k=>R(k).m&&R(k).m!=='O',add=(d,k,msg)=>{const m=R(k).m;if(m==='O')return;out.v.push({eid:e.id,d,k,lv:m,msg});};
  const info=n=>{const c=sfCode(e,n),p=P[c],x=sfPatCalc(p,S);return {n,c,p,k:p?p.k:(c?'?':''),x,abs:x.s!=null?{s:n*1440+x.s,e:n*1440+x.e,b:x.b||0,q:x.bq!=null?n*1440+x.bq:null}:null,early:x.s!=null&&x.s<sfRv(S,'eH')*60,nt:x.s!=null&&(x.x||x.night>=120)};};
  const D={};for(let n=n0-7;n<=n0+N;n++)D[n]=info(n);
  const holPub=sfRv(S,'holPub'),dstd=sfRv(S,'dstd')*60,wstd=sfRv(S,'wstd')*60,wkS=sfRv(S,'wkS')||1,small=sfRv(S,'small'),flex=sfRv(S,'flex'),lhd=Math.round(sfRv(S,'lhd'))||0,
    krSmall=small&&S.base!=='JP';   // 한국 5인 미만: 법정 52시간(제53조) · 가산(제56조) 미적용(빌드 3.26.3)
  const hwEst={};
  // 휴일근로 표시: 공휴일 근무(설정) + 휴일 없이 7일 근무한 주의 마지막 날
  const isHW={};for(let n=n0-7;n<=n0+N;n++){const q=D[n];if(SF_WORK(q.k)&&holPub&&hol.has(dstr(n)))isHW[n]=1;}
  const wkStart=n=>n-((isoDow(n)-wkS+7)%7);
  const weeks=[];for(let a=wkStart(n0);a<n0+N;a+=7)weeks.push(a);
  for(const a of weeks){let off=0,known=1,work=0;for(let n=a;n<a+7;n++){const q=D[n]||info(n);D[n]=q;if(q.k==='O'||q.k==='H')off++;else if(!q.k)known=0;if(SF_WORK(q.k))work++;}
    if(lhd>=1&&lhd<=7){for(let n=a;n<a+7;n++){const q=D[n];if(SF_WORK(q.k)&&isoDow(n)===lhd)isHW[n]=1;}}
    else if(work===7){isHW[a+6]=1;hwEst[a+6]=1;}   // 법정휴일 미지정: 7일 근무한 주의 마지막 날로 추정
    if(on('rest')&&known&&off<(+R('rest').v||1)){const last=Math.min(a+6,n0+N-1);if(last>=n0)add(last-n0+1,'rest',`${dstr(a).slice(5)}부터 한 주에 휴일 ${off}일(기준 ${R('rest').v}일 이상)`);}}
  // 일 단위
  let otDay=0;for(let n=n0;n<n0+N;n++){const d=n-n0+1,q=D[n],t=out.tot;out.day[d]={hw:0,ot:0,night:0};
    if(!q.k)continue;if(q.k==='?'){out.v.push({eid:e.id,d,k:'code',lv:'W',msg:`「${q.c}」은 등록되지 않은 근무 코드`});continue;}
    if(q.k==='O'||q.k==='H'){t.off++;const w=isoDow(n);if(w>=6)t.wknd++;continue;}
    if(q.k==='L'){t.leave++;continue;}if(q.k==='X')continue;
    t.wd++;t.w+=q.x.w;t.night+=q.x.night;out.day[d].night=q.x.night;if(q.early)t.early++;if(q.nt)t.nightN++;
    if(isHW[n]){t.hw+=q.x.w;t.hw8+=Math.min(q.x.w,480);t.hwx+=Math.max(0,q.x.w-480);out.day[d].hw=q.x.w;}
    else if(!flex){const o=Math.max(0,q.x.w-dstd);otDay+=o;out.day[d].ot=o;}
    // 휴게
    if(on('brk')&&SF_WORK(q.k)){const b=q.x.b||0,w=q.x.span-b;const nd=sfBrkNeed(w,S);if(b<nd)add(d,'brk',`${q.c} 근무 ${sfH(w)}시간 · 휴게 ${b}분(기준 ${nd}분 이상)`);}
    if(on('dMax')&&q.x.w>R('dMax').v*60)add(d,'dMax',`${q.c} ${sfH(q.x.w)}시간(기준 ${R('dMax').v}시간)`);
    if(on('staff')){if(q.nt&&e.night===0)add(d,'staff',`${e.nm}: 야간 근무 불가인데 ${q.c}`);if(q.early&&e.early===0)add(d,'staff',`${e.nm}: 이른 출근 불가인데 ${q.c}`);}
    if(on('skill')&&q.p&&q.p.sk&&!(e.sk||[]).includes(q.p.sk))add(d,'skill',`${q.c}는 「${q.p.sk}」 자격 필요`);
    if(on('skx')){const ds=dstr(n);if(q.p&&q.p.sk&&(e.sk||[]).includes(q.p.sk)&&e.sx&&e.sx[q.p.sk]&&ds>e.sx[q.p.sk])add(d,'skx',`「${q.p.sk}」 자격이 ${e.sx[q.p.sk].slice(5)}에 만료 — ${q.c} 배치 불가`);if(e.ps&&ds>e.ps&&q.k==='W')add(d,'skx',`공항 출입증이 ${e.ps.slice(5)}에 만료`);}   // 자격 · 출입증 만료(3.27.0)
    // 근무 간격 · 야간 다음 날
    let pv=null;for(let k=1;k<=2;k++){const z=D[n-k];if(z&&z.abs){pv=z;break;}if(z&&z.k&&!SF_WORK(z.k))break;}
    if(pv&&q.abs){const gap=q.abs.s-pv.abs.e;if(gap<0)out.v.push({eid:e.id,d,k:'ovl',lv:'B',msg:`앞 근무(${pv.c}, ${sfT(pv.abs.e%1440)}까지)와 시간이 겹침`});else if(on('intv')&&gap<R('intv').v*60)add(d,'intv',`퇴근 ${sfT(pv.abs.e%1440)} → 출근 ${sfT(q.x.s)} 간격 ${sfH(gap)}시간(기준 ${R('intv').v}시간)`);
      if(on('nNext')&&pv.nt&&pv.n===n-1&&q.x.s<720)add(d,'nNext',`야간 근무 다음 날 ${q.c}(${sfT(q.x.s)} 시작)`);}}
  // 운항관리사(3.212.0): 이 달의 근무마다 — 앞 달 근무도 이어서 봄
  if(on('dsp')&&(e.sk||[]).includes(SF_DSP)){const mx=(+R('dsp').v||10)*60,g=n=>{const q=D[n]||(D[n]=info(n));return !q.k||q.k==='?'?undefined:q.abs||(SF_WORK(q.k)?undefined:null);};for(let n=n0;n<n0+N;n++)for(const x of sfDspBad(g,n,mx))add(n-n0+1,'dsp',sfDspMsg(x,mx));}
  // 주 단위 연장 · 52시간
  let otWk=0;for(const a of weeks){let reg=0,all=0,od=0;for(let n=a;n<a+7;n++){const q=D[n];if(!q||!SF_WORK(q.k))continue;all+=q.x.w;if(isHW[n])continue;reg+=q.x.w;if(!flex)od+=Math.max(0,q.x.w-dstd);}
    const end=a+6;if(!flex&&end<n0+N&&end>=n0)otWk+=Math.max(0,reg-od-wstd);
    if(on('wkCo')&&all>R('wkCo').v*60){const last=Math.min(end,n0+N-1);if(last>=n0)add(last-n0+1,'wkCo',`${dstr(a).slice(5)}부터 한 주 ${sfH(all)}시간(회사 기준 ${R('wkCo').v}시간)`);}
    if(on('wk52')&&!krSmall&&all>R('wk52').v*60){const last=Math.min(end,n0+N-1);if(last>=n0)add(last-n0+1,'wk52',`${dstr(a).slice(5)}부터 한 주 ${sfH(all)}시간(기준 ${R('wk52').v}시간)`);}}
  const t=out.tot;
  if(flex){let reg=0;for(let n=n0;n<n0+N;n++){const q=D[n];if(q&&SF_WORK(q.k)&&!isHW[n])reg+=q.x.w;}t.ot=Math.max(0,reg-wstd*N/7);}else t.ot=otDay+otWk;
  t.ot60=Math.max(0,t.ot-3600);
  if(on('mOT')&&t.ot>R('mOT').v*60)add(N,'mOT',`월 시간외 ${sfH(t.ot)}시간(기준 ${R('mOT').v}시간)`);
  if(on('mOTH')&&t.ot+t.hw>=R('mOTH').v*60)add(N,'mOTH',`월 시간외 + 휴일 ${sfH(t.ot+t.hw)}시간(기준 ${R('mOTH').v}시간 미만)`);
  // 연속
  const run=(f,k,lab)=>{if(!on(k))return;let c=0;for(let n=n0-7;n<n0+N;n++){const q=D[n];if(q&&f(q))c++;else c=0;if(n>=n0&&c>R(k).v&&(!D[n+1]||!f(D[n+1])||n===n0+N-1))add(n-n0+1,k,`${lab} ${c}일 연속(기준 ${R(k).v}일)`);}};
  run(q=>SF_WORK(q.k),'consec','근무');run(q=>q.early,'eCon','이른 근무');run(q=>q.nt,'nCon','야간 근무');
  if(on('offM')){let filled=0;for(let n=n0;n<n0+N;n++)if(D[n].k)filled++;if(filled===N&&t.off<R('offM').v)add(N,'offM',`월 휴무 ${t.off}일(기준 ${R('offM').v}일 이상)`);}
  if(on('wkndM')&&t.wknd<R('wkndM').v){let filled=0;for(let n=n0;n<n0+N;n++)if(D[n].k)filled++;if(filled===N)add(N,'wkndM',`주말 휴무 ${t.wknd}일(기준 ${R('wkndM').v}일 이상)`);}
  if(on('ctr')&&e.wh>0){let filled=0;for(let n=n0;n<n0+N;n++)if(D[n].k)filled++;const paid=t.w+t.leave*dstd,tg=e.wh*60*N/7;if(filled===N&&Math.abs(paid-tg)>R('ctr').v*60)add(N,'ctr',`근무 + 연차 ${sfH(paid)}시간 · 계약 ${sfH(tg)}시간(차이 ${sfH(paid-tg)})`);}
  if(on('al')&&e.al!=null&&e.al!==''&&t.leave>+e.al)add(N,'al',`연차 ${t.leave}일 · 잔여 ${e.al}일`);
  // 요청
  const rq=sfReq(ym,e.id);for(const dk in rq){const r=rq[dk],d=+dk;if(d<1||d>N)continue;const q=D[n0+d-1];if(!q.k)continue;
    if((r.t==='O'||r.t==='L')&&r.must&&SF_WORK(q.k))add(d,'must',`필수 ${r.t==='L'?'연차':'휴무'} 요청 · 근무 ${q.c}`);
    else if(r.t==='O'&&!r.must&&SF_WORK(q.k))add(d,'pref',`희망 휴무 요청 · 근무 ${q.c}`);
    else if(r.t==='S'&&r.c&&q.c!==r.c)add(d,'pref',`희망 ${r.c} · 배치 ${q.c||'없음'}`);
    else if(r.t==='L'&&!r.must&&SF_WORK(q.k))add(d,'pref',`연차 요청 · 근무 ${q.c}`);}
  // 금액(통상시급이 있을 때, 법정 최소 기준 추정)
  {let ne=0;for(const n in hwEst)if(+n>=n0&&+n<n0+N&&D[n]&&SF_WORK(D[n].k))ne++;if(ne){t.hwEst=ne;out.v.push({eid:e.id,d:N,k:'lhdE',lv:'W',msg:S.base==='JP'?`법정휴일 요일이 지정되지 않아 휴일 없이 7일 근무한 주의 마지막 날 ${ne}일을 법정휴일근로로 추정(후생노동성 예시: 법정휴일을 특정하지 않은 경우 그 주에서 뒤에 오는 휴일) — 주 시작 요일 · 소정휴일이 취업규칙과 같을 때만 맞음, 휴일 가산 금액은 확정 아님(규칙 탭 「법정휴일(주휴일) 요일」)`:`주휴일 요일이 지정되지 않아 휴일 없이 7일 근무한 주의 마지막 날 ${ne}일을 휴일근로로 임시 추정 — 한국은 주휴일을 근로계약 · 취업규칙으로 정하므로 이 금액은 참고용이며 확정 급여에 사용하지 마세요(규칙 탭 「법정휴일(주휴일) 요일」에 정한 요일을 입력하세요)`});}}
  if(e.wage>0){const g=krSmall?0:1,w=e.wage/60,rOT=sfRv(S,'rOT')/100*g,r60=sfRv(S,'rOT60')/100*g,rN=sfRv(S,'rN')/100*g,rH=sfRv(S,'rH')/100*g,rH8=sfRv(S,'rH8')/100*g;
    t.pay=Math.round((t.ot-t.ot60)*w*(1+rOT)+t.ot60*w*(1+r60)+t.night*w*rN+t.hw8*w*(1+rH)+t.hwx*w*(1+rH8));}
  return out;}
// 지점 · 날짜별 인원 · 감독자 · 필요 인원 점검(30분 칸)
function sfCover(emps,ym,S,P,hol,stn){const n0=dnum(ym+'-01'),N=sfDays(ym),need=sfNeed(stn),R=k=>sfRule(S,k),res={v:[],cnt:{},short:{},bu:[]},BU={},BI={};
  for(let d=1;d<=N;d++){const n=n0+d-1,c=new Array(48).fill(0),sp=new Array(48).fill(0),cnt={};
    for(const e of emps){for(const k of [0,-1]){const q=sfCode(e,n+k),p=P[q];if(!p||!SF_WORK(p.k))continue;const x=sfPatCalc(p,S);if(x.s==null)continue;if(!k)cnt[q]=(cnt[q]||0)+1;
        if(x.bu)BU[q]=1;if(x.bi)BI[q]=1;for(let i=0;i<48;i++){if(sfAt(x,i*30-k*1440)){c[i]++;if((e.sk||[]).includes('감독')&&!(e.sx&&e.sx['감독']&&dstr(n)>e.sx['감독']))sp[i]++;}}}}
    res.cnt[d]=cnt;
    if(R('sup').m!=='O'){let bad=[];for(let i=0;i<48;i++)if(c[i]>0&&sp[i]===0)bad.push(i);if(bad.length)res.v.push({eid:'',d,k:'sup',lv:R('sup').m,msg:`감독자 없는 시간 ${sfRng(bad)}`});}
    const dw=hol.has(dstr(n))?8:isoDow(n),H=need[dw];if(H&&R('need').m!=='O'){const bad=[];let gap=0;for(let i=0;i<48;i++){const nd=+H[Math.floor(i/2)]||0;if(c[i]<nd){bad.push(i);gap=Math.max(gap,nd-c[i]);}}
      res.short[d]=gap;if(bad.length)res.v.push({eid:'',d,k:'need',lv:R('need').m,msg:`필요 인원 미달 ${sfRng(bad)}(최대 ${gap}명 부족)`});}}
  res.bu=Object.keys(BU).sort();if(res.bu.length&&(R('need').m!=='O'||R('sup').m!=='O'))res.v.push({eid:'',d:N,k:'bu',lv:'W',msg:`휴게 시작이 비어 있는 근무(${res.bu.slice(0,6).join(' · ')}${res.bu.length>6?' 외':''})는 휴게 중에도 인원으로 계산 — 이 날의 인원 · 감독자 수는 휴게 위치 미확정 상태의 최대 인원이며 충족 확정이 아님. 「근무 패턴」에 휴게 시작을 입력하면 휴게 시간을 제외하고 점검`});
  const bi=Object.keys(BI).sort();if(bi.length)res.v.push({eid:'',d:N,k:'bi',lv:'W',msg:`휴게 시작이 근무 시간 밖인 근무(${bi.slice(0,6).join(' · ')}${bi.length>6?' 외':''}) — 입력 오류로 보고 휴게를 제외하지 못함. 「근무 패턴」에서 휴게 시작을 수정해 주세요`});
  return res;}
function sfRng(ix){const o=[];let a=ix[0],b=ix[0];for(let i=1;i<=ix.length;i++){if(ix[i]===b+1){b=ix[i];continue;}o.push(sfT(a*30)+'–'+sfT(b*30+30));a=b=ix[i];}return o.slice(0,3).join(', ')+(o.length>3?tL(` 외 ${o.length-3}곳`,` +${o.length-3} more`):'');}

/* ── 화면 ── */
function sfCan(stn){const r=myRole();if(r==='A')return true;if(r!=='E')return false;const ms=myStn();return !ms||ms.includes(stn);}
function sfOpen(){plnInit();if(!SF.ym)SF.ym=today().slice(0,7);const st=Object.keys(DB.stn).sort();
  if(!SF.stn||!DB.stn[SF.stn]){const has=sfAll('emp|').map(e=>e.stn);SF.stn=st.find(c=>has.includes(c))||(myStn()||[])[0]||(st.includes($('stSel').value)?$('stSel').value:st[0])||'';}
  $('sfYm').value=SF.ym;$('sfStn').innerHTML=st.map(c=>`<option${c===SF.stn?' selected':''}>${c}</option>`).join('');
  $('sfDept').innerHTML='<option value="">전체 부서</option>'+SF_DEPT.map(d=>`<option${d===SF.dept?' selected':''}>${esc(d)}</option>`).join('');sfRender();}
function sfRender(){document.querySelectorAll('#sfTab button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===SF.tab)));
  document.querySelectorAll('.sfsec').forEach(s=>s.hidden=s.id!=='sf-'+SF.tab);
  const S=sfSetOf(SF.stn);$('sfSetNm').textContent=S.nm;
  if(SF.tab==='ros')sfRenderRos();else if(SF.tab==='req')sfRenderReq();else if(SF.tab==='emp')sfRenderEmp();else if(SF.tab==='pat')sfRenderPat();else if(SF.tab==='need')sfRenderNeed();else if(SF.tab==='rule')sfRenderRule();}
function sfFlash(id,t){const m=$(id);if(m){m.textContent=t;clearTimeout(m._t);m._t=setTimeout(()=>{m.textContent='';},5000);}}

/* 근무표 격자 */
function sfRenderRos(){const ym=SF.ym,stn=SF.stn,N=sfDays(ym),n0=dnum(ym+'-01'),S=sfSetOf(stn),P=sfPats(),hol=sfHolSet(S),emps=sfEmps(stn,SF.dept),R=sfRos(ym,stn),can=sfCan(stn)&&R.st!=='F',W='일월화수목금토';
  const box=$('sfGrid');if(!emps.length){box.innerHTML=`<div class="sfempty"><p><b>${esc(stn)} 지점에 등록된 직원이 없습니다.</b></p><p class="msg">「직원」 탭에서 직원을 등록하거나, 아래 단추로 예시 자료(운송 근무 패턴 · 직원 18명 · 필요 인원 · 이번 달 예시 근무표)를 등록해 볼 수 있습니다.</p><p><button class="btn pri" id="sfSample">예시 자료 불러오기</button></p></div>`;$('sfChk').innerHTML='';$('sfPal').innerHTML='';$('sfSt').textContent='';
    const b=$('sfSample');if(b)b.onclick=()=>{sfSample();sfRender();};return;}
  const EV={},V=[];for(const e of emps){EV[e.id]=sfEval(e,ym,S,P,hol);V.push(...EV[e.id].v);}const CV=sfCover(sfEmps(stn,''),ym,S,P,hol,stn);V.push(...CV.v);
  const vx={};for(const v of V){const k=v.eid+'|'+v.d;(vx[k]=vx[k]||[]).push(v);}
  const pay=emps.some(e=>e.wage>0);
  let h='<table class="sfg" id="sfTbl"><thead><tr><th class="sfnm">직원</th>';
  for(let d=1;d<=N;d++){const n=n0+d-1,w=isoDow(n)%7,hl=hol.has(dstr(n));h+=`<th class="sfd${w===0||hl?' sun':w===6?' sat':''}${dstr(n)===today()?' tdy':''}" data-col="${d}" title="${dstr(n)}${hl?' 공휴일':''}"><b>${d}</b><small>${W[w]}</small>${CV.short[d]?`<i class="sfsh" title="필요 인원 최대 ${CV.short[d]}명 부족">−${CV.short[d]}</i>`:''}${(vx['|'+d]||[]).length?'<i class="sfdv">!</i>':''}</th>`;}
  h+='<th class="sft">근무</th><th class="sft">휴무</th><th class="sft">시간</th><th class="sft">연장</th><th class="sft">야간</th><th class="sft">휴일</th>'+(pay?'<th class="sft">추가 지급</th>':'')+'<th class="sft">점검</th></tr></thead><tbody>';
  let lastDept=null;
  for(const e of emps){if(e.dept!==lastDept&&!SF.dept){h+=`<tr class="sfdep"><td colspan="${N+(pay?9:8)}">${esc(e.dept||'부서 없음')}</td></tr>`;lastDept=e.dept;}
    const rq=sfReq(ym,e.id),a=(R.a&&R.a[e.id])||{},lk=(R.lk&&R.lk[e.id])||{},E=EV[e.id],t=E.tot,nb=E.v.filter(v=>v.lv==='B').length,nw=E.v.filter(v=>v.lv==='W').length;
    h+=`<tr data-eid="${e.id}"><th class="sfnm"><b>${esc(e.nm)}</b><small>${esc([e.role,(e.sk||[]).includes('감독')&&e.role!=='감독'?'감독':''].filter(Boolean).join(' · '))}</small></th>`;
    for(let d=1;d<=N;d++){const c=a[d]||'',p=P[c],r=rq[d],vs=vx[e.id+'|'+d]||[],lv=vs.some(v=>v.lv==='B')?'B':vs.length?'W':'';
      const rqc=r?(r.t==='O'?(r.must?'rqo':'rqp'):r.t==='L'?'rql':'rqs'):'';
      h+=`<td class="sfc${lv?' v'+lv:''}${rqc?' '+rqc:''}${lk[d]?' lk':''}" data-d="${d}" style="${p&&p.col?'background:'+p.col:''}" title="${esc((c?(p?`${c} ${p.n}${p.s?' '+p.s+'–'+p.e:''}`:c+' (없는 코드)'):'빈칸')+(r?`\n요청: ${r.t==='O'?(r.must?'필수 휴무':'희망 휴무'):r.t==='L'?(r.must?'필수 연차':'연차'):'희망 '+(r.c||'')}${r.m?' · '+r.m:''}`:'')+(vs.length?'\n'+vs.map(v=>'• '+v.msg).join('\n'):''))}">${esc(c)}</td>`;}
    h+=`<td class="sft">${t.wd}</td><td class="sft">${t.off}${t.leave?`<small>+연${t.leave}</small>`:''}</td><td class="sft">${sfH(t.w)}</td><td class="sft${t.ot?' hl':''}">${sfH(t.ot)}</td><td class="sft">${sfH(t.night)}</td><td class="sft">${sfH(t.hw)}</td>${pay?`<td class="sft">${e.wage>0?t.pay.toLocaleString()+(t.hwEst?'<small title="법정휴일 미지정 — 휴일 가산은 추정">추정</small>':''):'–'}</td>`:''}<td class="sft">${nb?`<span class="sfb">${nb}</span>`:''}${nw?`<span class="sfw">${nw}</span>`:''}${!nb&&!nw?'<span class="sfok">✓</span>':''}</td></tr>`;}
  // 아래: 날짜별 근무 인원(패턴별)
  const codes=Object.values(P).filter(p=>SF_WORK(p.k)&&(!SF.dept||p.dept===SF.dept||!p.dept)).map(p=>p.c);
  h+='</tbody><tfoot>';for(const c of codes){let any=0,row=`<tr><th class="sfnm" title="${esc(P[c].n+(P[c].s?' '+P[c].s+'–'+P[c].e:''))}"><small class="mono">${esc(c)}</small></th>`;for(let d=1;d<=N;d++){const k=(CV.cnt[d]||{})[c]||0;if(k)any=1;row+=`<td class="sfcnt">${k||''}</td>`;}if(any)h+=row+`<td colspan="${pay?8:7}"></td></tr>`;}
  h+=`<tr class="sfsum"><th class="sfnm"><small>근무 인원 합계</small></th>`;for(let d=1;d<=N;d++){const k=Object.values(CV.cnt[d]||{}).reduce((a,b)=>a+b,0);h+=`<td class="sfcnt"><b>${k||''}</b></td>`;}h+=`<td colspan="${pay?8:7}"></td></tr></tfoot></table>`;
  box.innerHTML=h;
  // 상태 · 팔레트 · 점검 목록
  $('sfSt').innerHTML=R.st==='F'?`<span class="sfstf">확정</span> ${esc(R.fixBy||'')} ${R.fixAt?new Date(R.fixAt).toLocaleString():''}`:'<span class="sfstd">초안</span>';
  $('sfFix').textContent=R.st==='F'?'확정 해제':'확정';{const at=$('sfAtt');if(at)at.hidden=!(R.st==='F'&&window.__g&&window.__g.GS&&window.__g.GS.on);}$('sfSmpClr').hidden=!(sfHasSmp(stn)&&sfCan(stn));$('sfFix').disabled=!sfCan(stn);
  sfRenderPal(P,can);
  const nb=V.filter(v=>v.lv==='B').length,nw=V.filter(v=>v.lv==='W').length,EN={};for(const e of emps)EN[e.id]=e.nm;
  const VL=V.filter(v=>SF.vf==='all'||v.lv===SF.vf).sort((a,b)=>(a.lv==='B'?0:1)-(b.lv==='B'?0:1)||a.d-b.d);
  $('sfChk').innerHTML=`<div class="sfchh"><b>점검</b> <button class="sfvf${SF.vf==='all'?' on':''}" data-vf="all">전체 ${V.length}</button><button class="sfvf${SF.vf==='B'?' on':''}" data-vf="B"><span class="sfb">차단</span> ${nb}</button><button class="sfvf${SF.vf==='W'?' on':''}" data-vf="W"><span class="sfw">경고</span> ${nw}</button></div>`+
    (VL.length?'<ul>'+VL.slice(0,300).map(v=>{const rl=SF_RULES.find(x=>x.k===v.k)||(v.k==='code'?{n:'근무 코드'}:v.k==='ovl'?{n:'근무 겹침'}:v.k==='bu'?{n:'휴게 시작 미입력(최대 인원으로 계산)'}:v.k==='bi'?{n:'휴게 시작 입력 오류'}:v.k==='lhdE'?{n:'법정휴일 미지정'}:null);return `<li class="lv${v.lv}" data-ge="${v.eid}" data-gd="${v.d}"><span class="sfvd">${v.d}일</span> <b>${esc(v.eid?EN[v.eid]||'':'지점')}</b> <span class="sfvr">${esc(rl?rl.n:v.k)}</span><br><small>${esc(v.msg)}</small></li>`;}).join('')+'</ul>'+(VL.length>300?`<p class="msg">외 ${VL.length-300}건</p>`:''):'<p class="msg">위반 · 경고가 없습니다.</p>');
  sfSelPaint();}
function sfRenderPal(P,can){$('sfPal').classList.toggle('rqm',SF.mode!=='w');const ps=Object.values(P).filter(p=>!SF.dept||!p.dept||p.dept===SF.dept).sort((a,b)=>'WTSOHLX'.indexOf(a.k)-'WTSOHLX'.indexOf(b.k)||a.c.localeCompare(b.c));
  if(SF.mode==='w')$('sfPal').innerHTML=ps.map(p=>`<button class="sfp" data-pc="${esc(p.c)}" style="background:${esc(p.col||'#fff')}" ${can?'':'disabled'} title="${esc(p.n+(p.s?' '+p.s+'–'+p.e:'')+' · '+(SF_KIND[p.k]||''))}"><b>${esc(p.c)}</b><small>${esc(p.s?p.s+'–'+p.e:p.n)}</small></button>`).join('')+`<button class="sfp sfpx" data-pc="" ${can?'':'disabled'}>삭제</button><button class="sfp sfpl" data-lock="1" ${can?'':'disabled'} title="선택한 칸을 잠금 / 해제 — 잠근 칸은 변경하거나 복사로 덮어쓰지 않음">잠금</button>`;
  else $('sfPal').innerHTML=`<button class="sfp sfrq rqo" data-rq="O1" ${can?'':'disabled'}><b>필수 휴무</b></button><button class="sfp sfrq rqp" data-rq="O0" ${can?'':'disabled'}><b>희망 휴무</b></button><button class="sfp sfrq rql" data-rq="L1" ${can?'':'disabled'}><b>연차 신청</b></button><span class="sfrqs"><select id="sfRqC">${ps.filter(p=>SF_WORK(p.k)).map(p=>`<option>${esc(p.c)}</option>`).join('')}</select><button class="sfp sfrq rqs" data-rq="S" ${can?'':'disabled'}><b>희망 근무조</b></button></span><button class="sfp sfpx" data-rq="" ${can?'':'disabled'}>요청 삭제</button>`;}
function sfSelPaint(){document.querySelectorAll('#sfTbl td.sel').forEach(x=>x.classList.remove('sel'));for(const [eid,d] of SF.sel){const td=document.querySelector(`#sfTbl tr[data-eid="${eid}"] td[data-d="${d}"]`);if(td)td.classList.add('sel');}
  $('sfSelN').textContent=i18nMsgL(SF.sel.length?`${SF.sel.length}칸 선택`:'');}
function sfRowIds(){return [...document.querySelectorAll('#sfTbl tbody tr[data-eid]')].map(r=>r.dataset.eid);}
function sfSelRect(a,b){const ids=sfRowIds(),i0=ids.indexOf(a[0]),i1=ids.indexOf(b[0]),o=[];if(i0<0||i1<0)return [b];for(let i=Math.min(i0,i1);i<=Math.max(i0,i1);i++)for(let d=Math.min(a[1],b[1]);d<=Math.max(a[1],b[1]);d++)o.push([ids[i],d]);return o;}
function sfEditRos(fn,label){const ym=SF.ym,stn=SF.stn,k='ros|'+ym+'|'+stn,R=JSON.parse(JSON.stringify(sfRos(ym,stn)));R.a=R.a||{};R.lk=R.lk||{};if(R.st==='F'){sfFlash('sfMsg','확정된 근무표입니다. 수정하려면 「확정 해제」를 누르세요.');return;}
  SF.undo.push({k,prev:JSON.stringify(sfRos(ym,stn))});if(SF.undo.length>60)SF.undo.shift();fn(R);sfPut(k,R);sfRenderRos();if(label)sfFlash('sfMsg',label);}
function sfApply(code){if(!SF.sel.length){sfFlash('sfMsg','먼저 칸을 선택하세요(누르기 · 끌기 · Shift+누르기).');return;}let n=0,sk=0;
  sfEditRos(R=>{for(const [eid,d] of SF.sel){if(R.lk[eid]&&R.lk[eid][d]){sk++;continue;}const a=R.a[eid]=R.a[eid]||{};if(code)a[d]=code;else delete a[d];n++;}},'');sfFlash('sfMsg',`${n}칸 ${code?code+' 입력':'지움'}${sk?` · 잠긴 칸 ${sk}개 건너뜀`:''}`);}
function sfLock(){if(!SF.sel.length)return;sfEditRos(R=>{const all=SF.sel.every(([e,d])=>R.lk[e]&&R.lk[e][d]);for(const [eid,d] of SF.sel){const l=R.lk[eid]=R.lk[eid]||{};if(all)delete l[d];else l[d]=1;}},'잠금을 변경했습니다.');}
function sfSetReq(t){if(!SF.sel.length){sfFlash('sfMsg','먼저 칸을 선택하세요.');return;}const ym=SF.ym,by={};for(const [eid,d] of SF.sel)(by[eid]=by[eid]||[]).push(d);
  for(const eid in by){const k='req|'+ym+'|'+eid,r=JSON.parse(JSON.stringify(sfRec(k)||{d:{}}));r.d=r.d||{};for(const d of by[eid]){if(!t)delete r.d[d];else if(t==='S')r.d[d]={t:'S',c:($('sfRqC')||{}).value||''};else r.d[d]={t:t[0],must:t[1]==='1'?1:0};}sfPut(k,r);}
  sfRenderRos();sfFlash('sfMsg',t?'요청을 등록했습니다.':'요청을 삭제했습니다.');}
function sfCopyPrev(){const ym=SF.ym,pv=sfAddYm(ym,-1),Rp=sfRos(pv,SF.stn),n0=dnum(ym+'-01'),p0=dnum(pv+'-01'),Np=sfDays(pv),N=sfDays(ym);if(!Rp.a||!Object.keys(Rp.a).length){sfFlash('sfMsg','지난달 근무표가 없습니다.');return;}
  // 같은 요일로 맞춤: 이번 달 d일 ← 지난달에서 4주(28일) 또는 5주 앞 같은 요일
  let n=0;sfEditRos(R=>{for(const e of sfEmps(SF.stn,SF.dept)){const src=Rp.a[e.id]||{},a=R.a[e.id]=R.a[e.id]||{},lk=R.lk[e.id]||{};for(let d=1;d<=N;d++){if(a[d]||lk[d])continue;let sd=n0+d-1-28;if(sd-p0+1>Np)sd-=7;while(sd>=p0+Np)sd-=7;const c=src[sd-p0+1];if(sd>=p0&&c){a[d]=c;n++;}}}},'');sfFlash('sfMsg',`지난달 같은 요일 근무를 빈칸 ${n}개에 복사했습니다.`);}
function sfRepeatWeek(){if(!SF.sel.length){sfFlash('sfMsg','반복할 칸(한 주 이하)을 선택하세요.');return;}const ds=SF.sel.map(x=>x[1]),d0=Math.min(...ds),d1=Math.max(...ds),len=d1-d0+1,N=sfDays(SF.ym);if(len>7){sfFlash('sfMsg','반복할 칸은 7일 이하로 선택하세요.');return;}
  const ids=[...new Set(SF.sel.map(x=>x[0]))];let n=0;sfEditRos(R=>{for(const eid of ids){const a=R.a[eid]=R.a[eid]||{},lk=R.lk[eid]||{};for(let d=d1+1;d<=N;d++){if(lk[d])continue;const c=a[d0+((d-d0)%7)];if((d-d0)%7>=len)continue;if(c){a[d]=c;n++;}else delete a[d];}}},'');sfFlash('sfMsg',`선택한 주를 이번 달 끝까지 반복했습니다(${n}칸).`);}
async function sfFixToggle(){const ym=SF.ym,stn=SF.stn,k='ros|'+ym+'|'+stn,R=JSON.parse(JSON.stringify(sfRos(ym,stn)));
  if(R.st==='F'){R.st='D';delete R.fixAt;delete R.fixBy;sfPut(k,R);try{audLog('근무표 확정 해제',stn+' '+ym);}catch(e){}sfRenderRos();return;}
  const S=sfSetOf(stn),P=sfPats(),hol=sfHolSet(S),emps=sfEmps(stn,'');let nb=0,blank=0;const N=sfDays(ym);for(const e of emps){nb+=sfEval(e,ym,S,P,hol).v.filter(v=>v.lv==='B').length;for(let d=1;d<=N;d++)if(!((R.a||{})[e.id]||{})[d])blank++;}
  nb+=sfCover(emps,ym,S,P,hol,stn).v.filter(v=>v.lv==='B').length;
  if(nb){sfFlash('sfMsg',`「차단」 항목이 ${nb}건 있어 확정할 수 없습니다. 오른쪽 점검 목록을 확인하세요.`);return;}
  if(blank&&!(await ask(`빈칸이 ${blank}개 있습니다. 그래도 확정하시겠습니까?`)))return;
  R.st='F';R.fixAt=Date.now();R.fixBy=DB.ui.me||'';sfPut(k,R);try{audLog('근무표 확정',stn+' '+ym);}catch(e){}sfRenderRos();sfFlash('sfMsg','확정했습니다. 직원 개인 근무표 · 인쇄 · 엑셀에 이 판이 쓰입니다.');}
function sfCsv(){const ym=SF.ym,stn=SF.stn,N=sfDays(ym),S=sfSetOf(stn),P=sfPats(),hol=sfHolSet(S),emps=sfEmps(stn,SF.dept),R=sfRos(ym,stn),q=s=>'"'+String(s==null?'':s).replace(/"/g,'""')+'"';
  const head=['사번','이름','부서','직무'];for(let d=1;d<=N;d++)head.push(d+'일');head.push('근무일','휴무','연차','근무시간','연장','야간','휴일근로','추가 지급(추정)');
  const rows=[head.map(q).join(',')];for(const e of emps){const t=sfEval(e,ym,S,P,hol).tot,a=(R.a||{})[e.id]||{},r=[e.no,e.nm,e.dept,e.role];for(let d=1;d<=N;d++)r.push(a[d]||'');r.push(t.wd,t.off,t.leave,sfH(t.w),sfH(t.ot),sfH(t.night),sfH(t.hw),e.wage>0?t.pay:'');rows.push(r.map(q).join(','));}
  const name=`근무표_${stn}_${ym}${R.st==='F'?'_확정':'_초안'}.csv`;try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+rows.join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download=dlNm(name);document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);}catch(e){}}
function sfPrint(){const ym=SF.ym,stn=SF.stn,R=sfRos(ym,stn),t=$('sfTbl');if(!t)return;const w=window.open('','_blank');if(!w){sfFlash('sfMsg','팝업이 막혀 인쇄 창을 열지 못했습니다.');return;}
  const css='@page{size:A3 landscape;margin:8mm}body{font:10px "Noto Sans KR",sans-serif;color:#111}h1{font-size:14px;margin:0 0 6px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:1px 2px;text-align:center;white-space:nowrap}th small{display:block;font-weight:400;color:#555}.sfnm{text-align:left}tr.sfdep td{background:#eef2f7;text-align:left;font-weight:700}i{display:none}.sft small{display:none}';
  w.document.write(`<!doctype html><meta charset="utf-8"><title>${tL('근무표','Roster')} ${stn} ${ym}</title><style>${css}</style><h1>${tL('근무표','Roster')} · ${esc(stn)} · ${ym} · ${R.st==='F'?tL('확정','Confirmed'):tL('초안','Draft')}${SF.dept?' · '+esc(SF.dept):''}</h1>${t.outerHTML}<p style="margin-top:6px;color:#666">Liberaura · © ac-note.com</p><script>setTimeout(()=>print(),300)<\/script>`);w.document.close();}

/* 요청 탭 */
function sfRenderReq(){const ym=SF.ym,emps=sfEmps(SF.stn,SF.dept),cfg=sfRec('cfg')||{},dl=(cfg.reqDl||{})[SF.stn+'|'+ym]||'',mx=cfg.mustMax!=null?cfg.mustMax:4,can=sfCan(SF.stn);
  let h=`<div class="fields"><label class="fld"><span>요청 마감일</span><input type="date" id="sfRqDl" value="${esc(dl)}" ${can?'':'disabled'}></label><label class="fld"><span>1인 필수 휴무 상한(일)</span><input type="number" id="sfRqMx" min="0" max="31" value="${mx}" ${can?'':'disabled'}></label><span class="msg">요청은 「근무표」 탭에서 「요청 입력」으로 전환한 후 칸을 선택해 입력하거나, 아래에 엑셀에서 복사해 붙여넣습니다.</span></div>`;
  h+='<div class="sfscr"><table class="slt sfrt"><tr><th>직원</th><th>필수 휴무</th><th>희망 휴무</th><th>연차</th><th>희망 근무조</th><th>내용</th></tr>';
  for(const e of emps){const r=sfReq(ym,e.id),L=Object.entries(r).sort((a,b)=>a[0]-b[0]),c=t=>L.filter(([,x])=>t(x)).length,mo=c(x=>x.t==='O'&&x.must);
    h+=`<tr><td class="l"><b>${esc(e.nm)}</b> <small>${esc(e.dept||'')}</small></td><td class="c${mo>mx?' sfover':''}">${mo}${mo>mx?' (상한 초과)':''}</td><td class="c">${c(x=>x.t==='O'&&!x.must)}</td><td class="c">${c(x=>x.t==='L')}</td><td class="c">${c(x=>x.t==='S')}</td><td class="l">${L.map(([d,x])=>tL(`${d}일 ${x.t==='O'?(x.must?'필수휴무':'희망휴무'):x.t==='L'?'연차':x.c||''}`,`${d} ${x.t==='O'?(x.must?'Must be off':'Prefers off'):x.t==='L'?'Annual leave':x.c||''}`)).join(', ')||'–'}</td></tr>`;}
  h+='</table></div><details class="sfimp"><summary>엑셀에서 붙여넣기</summary><p class="msg">한 줄에 「이름 · 날짜(일) · 종류」를 탭(엑셀 칸)으로 나눠 붙여넣습니다. 종류: 필수휴무 · 희망휴무 · 연차 · 근무조 코드(예: E1). 날짜는 「5」, 「5,6,7」, 「5-7」 모두 됩니다.</p><textarea id="sfRqImp" rows="6" placeholder="'+tL('김하늘\t5-7\t필수휴무&#10;박서준\t12\t연차&#10;이도윤\t20\tL1','SP0101\t5-7\trequired day off&#10;SP0102\t12\tannual leave&#10;SP0103\t20\tL1')+'"></textarea><div class="fields"><button class="btn pri" id="sfRqGo">가져오기</button><span class="msg" id="sfRqMsg"></span></div></details>';
  $('sf-req').innerHTML=h;}
function sfReqImport(){const ym=SF.ym,N=sfDays(ym),emps=sfEmps(SF.stn,''),P=sfPats(),by={};let ok=0,bad=[];
  for(const ln of $('sfRqImp').value.split(/\r?\n/)){if(!ln.trim())continue;const a=ln.split(/\t|,(?=\D)/).map(s=>s.trim());const e=emps.find(x=>x.nm===a[0]||x.no===a[0]);if(!e||a.length<3){bad.push(ln);continue;}
    const ds=[];for(const part of a[1].split(/[,\s]+/)){const m=/^(\d+)(?:-(\d+))?$/.exec(part);if(!m)continue;for(let d=+m[1];d<=(+m[2]||+m[1]);d++)if(d>=1&&d<=N)ds.push(d);}
    const ty=a[2],v=/^(꼭|필수|required)/i.test(ty)?{t:'O',must:1}:/^(휴|희망|preferred|day off)/i.test(ty)?{t:'O',must:0}:/^(연|annual)/i.test(ty)?{t:'L',must:1}:P[ty]?{t:'S',c:ty}:null;if(!v||!ds.length){bad.push(ln);continue;}
    const r=by[e.id]=by[e.id]||JSON.parse(JSON.stringify(sfRec('req|'+ym+'|'+e.id)||{d:{}}));r.d=r.d||{};for(const d of ds){r.d[d]=Object.assign({},v);ok++;}}
  for(const id in by)sfPut('req|'+ym+'|'+id,by[id]);sfRenderReq();sfFlash('sfRqMsg',`${ok}칸 가져왔습니다.${bad.length?` 인식할 수 없는 행 ${bad.length}개: ${bad.slice(0,2).join(' / ')}`:''}`);}

/* 직원 탭 */
function sfRenderEmp(){const emps=sfEmps(SF.stn,SF.dept),can=sfCan(SF.stn);const _S=sfSetOf(SF.stn),_PT=sfaPT(sfPats(),_S);
  let h=`<p class="msg">이 지점(${esc(SF.stn)}) 직원입니다. 통상시급을 입력하면 연장 · 야간 · 휴일 추가 지급액(법정 최소 기준 추정)을 계산합니다. 시급 · 금액은 지점 담당 · 관리자에게만 표시됩니다.</p><div class="sfscr"><table class="slt sfet"><tr><th>사번</th><th>이름</th><th>부서</th><th>직무</th><th>자격</th><th title="자격 · 공항 출입증의 만료일. 만료 후에는 그 자격이 필요한 근무조에 배치할 수 없고(출입증은 모든 근무), 만료 전에 홈 · 정기 업무에 알립니다">만료일</th><th>고용</th><th>주 계약시간</th><th>야간 가능</th><th>이른 출근</th><th title="자동 초안이 이 직원에게 추가할 수 있는 근무조. 비우면 부서 · 자격에 맞는 근무조(흐린 글자)를 사용합니다">자동 배치 근무조</th><th>연차 잔여</th>${can?'<th>통상시급</th>':''}<th></th></tr>`;
  for(const e of emps){h+=`<tr data-emp="${e.id}"><td><input class="mono" data-f="no" value="${esc(e.no||'')}" style="width:62px" ${can?'':'disabled'}></td><td><input data-f="nm" value="${esc(e.nm)}" style="width:90px" ${can?'':'disabled'}></td>
      <td><select data-f="dept" ${can?'':'disabled'}>${SF_DEPT.map(d=>`<option${d===e.dept?' selected':''}>${esc(d)}</option>`).join('')}</select></td><td><input data-f="role" value="${esc(e.role||'')}" style="width:76px" ${can?'':'disabled'}></td>
      <td class="sfsk">${SF_SK.map(s=>`<label class="sfskc${(e.sk||[]).includes(s)?' on':''}"><input type="checkbox" data-sk="${esc(s)}" ${(e.sk||[]).includes(s)?'checked':''} ${can?'':'disabled'}>${esc(s)}</label>`).join('')}</td>
      <td class="c nw"><button class="btn sm sfsxb" data-sx="${e.id}" aria-expanded="${SF.sx===e.id}">${sfSxBadge(e)}</button></td>
      <td><select data-f="emp" ${can?'':'disabled'}>${['정규','시간제','파견','계약'].map(x=>`<option${x===e.emp?' selected':''}>${x}</option>`).join('')}</select></td>
      <td><input type="number" data-f="wh" value="${e.wh!=null?e.wh:40}" min="0" max="60" style="width:56px" ${can?'':'disabled'}></td>
      <td class="c"><input type="checkbox" data-f="night" ${e.night!==0?'checked':''} ${can?'':'disabled'}></td><td class="c"><input type="checkbox" data-f="early" ${e.early!==0?'checked':''} ${can?'':'disabled'}></td><td><input class="mono" data-f="pc" value="${esc(e.pc||'')}" placeholder="${esc(sfaAllow(Object.assign({},e,{pc:''}),_PT,_S).map(x=>_PT[x].c).join(' '))}" style="width:118px" ${can?'':'disabled'}></td>
      <td><input type="number" data-f="al" value="${e.al!=null?e.al:''}" min="0" step="0.5" style="width:56px" ${can?'':'disabled'}></td>${can?`<td><input type="number" data-f="wage" value="${e.wage||''}" min="0" style="width:80px"></td>`:''}
      <td>${can?`<button class="btn sm" data-del="${e.id}">삭제</button>`:''}</td></tr>`;
    if(SF.sx===e.id)h+=`<tr class="sfsxr" data-emp="${e.id}"><td colspan="${can?14:13}"><div class="fields"><b>${esc(e.nm)} 만료일</b>${(e.sk||[]).map(s=>`<label class="fld"><span>${esc(s)}</span><input type="date" data-sxk="${esc(s)}" value="${esc((e.sx&&e.sx[s])||'')}" ${can?'':'disabled'}></label>`).join('')}<label class="fld"><span>공항 출입증</span><input type="date" data-f="ps" value="${esc(e.ps||'')}" ${can?'':'disabled'}></label><button class="btn sm" data-sx="${e.id}">닫기</button><span class="msg">만료일은 그날까지 유효합니다. 비워 두면 만료 없음으로 처리합니다.</span></div></td></tr>`;}
  h+=`</table></div>${can?`<div class="fields"><button class="btn pri" id="sfEmpAdd">직원 추가</button>${emps.length?'':'<button class="btn" id="sfSample2">예시 자료 불러오기</button>'}<span class="msg" id="sfEmpMsg"></span></div>`:''}`;
  $('sf-emp').innerHTML=h;}
/* 자격 · 출입증 만료(3.27.0): 직원 기록 sx = {자격: 만료일} · ps = 출입증 만료일. 만료일까지 유효 */
function sfSxAll(e){const o=[];for(const s of (e.sk||[]))if(e.sx&&e.sx[s])o.push({what:s+' 자격',date:e.sx[s]});if(e.ps)o.push({what:'공항 출입증',date:e.ps});return o.sort((a,b)=>a.date.localeCompare(b.date));}
function sfSxBadge(e){const L=sfSxAll(e);if(!L.length)return '<span class="msg">입력</span>';const t0=dnum(today()),x=L[0],dd=dnum(x.date)-t0;return `<span class="${dd<0?'neg':dd<=30?'stw':''}">${esc(x.what.replace(/ 자격$/,''))} ${x.date.slice(2)}</span>${L.length>1?` <small>외 ${L.length-1}</small>`:''}`;}
/* 지점의 만료 임박 · 지난 것: 같은 종류 · 같은 날짜끼리 묶음. days = 며칠 앞까지(없으면 규칙의 알림 일수) */
function sfQualList(stn,days){plnInit();const t0=dnum(today()),G={};for(const e of sfAll('emp|')){if(stn&&e.stn!==stn)continue;const S=sfSetOf(e.stn);if(sfRule(S,'skx').m==='O')continue;const lim=days!=null?days:(+sfRule(S,'skx').v||30);
    for(const x of sfSxAll(e)){const dd=dnum(x.date)-t0;if(dd>lim||dd<-60)continue;const k=e.stn+'|'+x.what+'|'+x.date,g=G[k]=G[k]||{stn:e.stn,what:x.what,date:x.date,dd,n:0,names:[]};g.n++;g.names.push(e.nm);}}
  return Object.values(G).sort((a,b)=>a.dd-b.dd||a.what.localeCompare(b.what));}
function sfEmpChange(el){const tr=el.closest('[data-emp]');if(!tr)return;const k='emp|'+tr.dataset.emp,e=JSON.parse(JSON.stringify(sfRec(k)));if(!e)return;
  if(el.dataset.sxk){e.sx=Object.assign({},e.sx||{});if(el.value)e.sx[el.dataset.sxk]=el.value;else delete e.sx[el.dataset.sxk];sfPut(k,e);sfRenderEmp();sfFlash('sfEmpMsg','저장했습니다.');try{todoBadge();}catch(x){}return;}
  if(el.dataset.sk){const s=el.dataset.sk,L=new Set(e.sk||[]);el.checked?L.add(s):L.delete(s);e.sk=[...L];el.parentNode.classList.toggle('on',el.checked);if(!el.checked&&e.sx&&e.sx[s]){e.sx=Object.assign({},e.sx);delete e.sx[s];}}
  else{const f=el.dataset.f;if(el.type==='checkbox')e[f]=el.checked?1:0;else if(el.type==='number')e[f]=el.value===''?(f==='al'?'':0):+el.value;else e[f]=el.value.trim();}
  if(!e.nm){sfFlash('sfEmpMsg','이름은 비울 수 없습니다.');return;}sfPut(k,e);sfFlash('sfEmpMsg','저장했습니다.');}
function sfEmpAdd(){const id='E'+Date.now().toString(36);sfPut('emp|'+id,{id,nm:'새 직원',no:'',stn:SF.stn,dept:SF.dept||SF_DEPT[0],role:'',sk:[],emp:'정규',wh:40,night:1,early:1,al:15,wage:0});sfRenderEmp();}
async function sfEmpDel(id){const e=sfRec('emp|'+id);if(!e||!(await ask(`${e.nm} 직원을 삭제하시겠습니까? (근무표 기록은 남습니다)`)))return;sfPut('emp|'+id,Object.assign({},e,{del:1}));sfRenderEmp();}

/* 근무 패턴 탭 */
function sfRenderPat(){const P=Object.values(sfPats()).sort((a,b)=>'WTSOHLX'.indexOf(a.k)-'WTSOHLX'.indexOf(b.k)||a.c.localeCompare(b.c)),S=sfSetOf(SF.stn),can=myRole()!=='V';
  let h=`<p class="msg">근무 패턴은 모든 지점이 함께 사용합니다. 근무시간 · 야간 · 휴게 점검은 이 지점 규칙 세트(${esc(S.nm)}) 기준으로 계산합니다. 휴게 시작을 입력하면 야간 시간이 정확해지고, 비우면 비례로 계산합니다.</p><div class="sfscr"><table class="slt sfpt"><tr><th>코드</th><th>이름</th><th>부서</th><th>종류</th><th>시작</th><th>끝</th><th>휴게(분)</th><th>휴게 시작</th><th>필요 자격</th><th>색</th><th>근무시간</th><th>야간</th><th>휴게 점검</th><th></th></tr>`;
  for(const p of P){const x=sfPatCalc(p,S),nd=SF_WORK(p.k)?sfBrkNeed(x.w,S):0,ok=!SF_WORK(p.k)||(+p.b||0)>=nd,dis=can?'':'disabled';
    h+=`<tr data-pat="${esc(p.c)}"><td class="mono"><b>${esc(p.c)}</b></td><td><input data-f="n" value="${esc(p.n||'')}" style="width:96px" ${dis}></td><td><select data-f="dept" ${dis}><option value="">공통</option>${SF_DEPT.map(d=>`<option${d===p.dept?' selected':''}>${esc(d)}</option>`).join('')}</select></td>
      <td><select data-f="k" ${dis}>${Object.keys(SF_KIND).map(k=>`<option value="${k}"${k===p.k?' selected':''}>${SF_KIND[k]}</option>`).join('')}</select></td>
      <td><input class="tm" data-f="s" value="${esc(p.s||'')}" ${dis}></td><td><input class="tm" data-f="e" value="${esc(p.e||'')}" ${dis}></td><td><input type="number" data-f="b" value="${p.b||0}" min="0" step="5" style="width:58px" ${dis}></td><td><input class="tm" data-f="bs" value="${esc(p.bs||'')}" ${dis}></td>
      <td><select data-f="sk" ${dis}><option value="">없음</option>${SF_SK.map(s=>`<option${s===p.sk?' selected':''}>${esc(s)}</option>`).join('')}</select></td><td><input type="color" data-f="col" value="${esc(p.col||'#ffffff')}" ${dis}></td>
      <td class="c">${SF_WORK(p.k)?sfH(x.w)+'시간'+(x.x?' <small>(다음 날까지)</small>':''):p.k==='L'?sfH(x.w)+'시간(유급)':'–'}</td><td class="c">${x.night?sfH(x.night)+'시간':'–'}</td><td class="c">${SF_WORK(p.k)?(ok?'<span class="sfok">✓</span>':`<span class="sfb">부족</span> <small>${nd}분 필요</small>`):''}${SF_WORK(p.k)&&x.bi?' <span class="sfb">휴게 시작이 근무 시간 밖</span>':SF_WORK(p.k)&&x.bu?' <small class="msg">휴게 시작 미입력</small>':''}</td><td>${can?`<button class="btn sm" data-pdel="${esc(p.c)}">삭제</button>`:''}</td></tr>`;}
  h+=`</table></div>${can?`<div class="fields"><label class="fld"><span>새 코드</span><input id="sfPatNew" class="mono" maxlength="4" style="width:64px" placeholder="L3"></label><button class="btn pri" id="sfPatAdd">패턴 추가</button>${P.length?'':'<button class="btn" id="sfPat0">예시 패턴(운송) 불러오기</button>'}<span class="msg" id="sfPatMsg"></span></div>`:''}`;
  $('sf-pat').innerHTML=h;}
function sfPatChange(el){const tr=el.closest('[data-pat]');if(!tr)return;const k='pat|'+tr.dataset.pat,p=JSON.parse(JSON.stringify(sfRec(k)));if(!p)return;const f=el.dataset.f;let v=el.value;
  if(f==='s'||f==='e'||f==='bs'){v=v.trim();if(v&&sfHM(v)==null){sfFlash('sfPatMsg','시각은 05:30처럼 입력하세요(24:00까지).');return;}if(v){const m=sfHM(v);v=pad(Math.floor(m/60))+':'+pad(m%60);}}
  p[f]=f==='b'?+v||0:v;const x=SF_WORK(p.k)?sfPatCalc(p,sfSetOf(SF.stn)):null;
  if(x&&x.bi&&(f==='bs'||f==='b')){sfFlash('sfPatMsg',`휴게 시작 ${p.bs}부터 ${p.b}분이 근무 시간(${p.s}–${p.e}) 안에 들어가지 않아 저장하지 않았습니다.`);sfRenderPat();return;}   // 오입력은 저장 제한(3.26.4)
  sfPut(k,p);sfRenderPat();sfFlash('sfPatMsg',x&&x.bi?`저장했습니다. 휴게 시작 ${p.bs}이 변경된 근무 시간 밖이 되었습니다 — 휴게 시작을 수정해 주세요.`:'저장했습니다.');}
function sfPatAdd(){const c=($('sfPatNew').value||'').trim();if(!c){sfFlash('sfPatMsg','코드를 입력하세요.');return;}if(sfRec('pat|'+c)){sfFlash('sfPatMsg','이미 있는 코드입니다.');return;}sfPut('pat|'+c,{c,n:'새 근무',dept:'',k:'W',s:'09:00',e:'18:00',b:60,bs:'',sk:'',col:'#eef2ff'});sfRenderPat();}
function sfPat0(){for(const a of SF_PAT0){if(sfRec('pat|'+a[0]))continue;planSave('sft','pat|'+a[0],{smp:1,c:a[0],n:a[1],dept:a[2],k:a[3],s:a[4],e:a[5],b:a[6],bs:a[7],sk:a[8],col:a[9]});}dirty();}

/* 필요 인원 탭 */
function sfRenderNeed(){const H=sfNeed(SF.stn),can=sfCan(SF.stn),W=['','월','화','수','목','금','토','일','공휴일'];
  let h=`<p class="msg">${esc(SF.stn)} 지점의 시간대별 최소 근무 인원(부서 합계)입니다. 비워 두면 그 시간은 점검하지 않습니다. 근무표 머리의 「−2」는 그날 가장 많이 부족한 인원입니다.</p><div class="sfnw"><table class="slt sfnt"><tr><th>시간</th>${W.slice(1).map(w=>`<th>${w}</th>`).join('')}</tr>`;
  for(let i=0;i<24;i++){h+=`<tr><th class="mono">${pad(i)}–${pad(i+1)}</th>`;for(let w=1;w<=8;w++){const v=(H[w]||[])[i];h+=`<td><input type="number" min="0" max="99" data-nw="${w}" data-nh="${i}" value="${v||v===0?v:''}" ${can?'':'disabled'}></td>`;}h+='</tr>';}
  h+=`</table></div>${can?`<div class="fields"><button class="btn" id="sfNeedCopy">월요일 값을 모든 요일에 복사</button><span class="msg" id="sfNeedMsg"></span></div>`:''}`;$('sf-need').innerHTML=h;}
function sfNeedChange(el){const k='need|'+SF.stn,r=JSON.parse(JSON.stringify(sfRec(k)||{h:{}}));r.h=r.h||{};const w=el.dataset.nw,i=+el.dataset.nh;r.h[w]=r.h[w]||new Array(24).fill('');r.h[w][i]=el.value===''?'':+el.value;sfPut(k,r);sfFlash('sfNeedMsg','저장했습니다.');}
function sfNeedCopy(){const k='need|'+SF.stn,r=JSON.parse(JSON.stringify(sfRec(k)||{h:{}}));r.h=r.h||{};const m=r.h[1]||[];for(let w=2;w<=8;w++)r.h[w]=m.slice();sfPut(k,r);sfRenderNeed();sfFlash('sfNeedMsg','복사했습니다.');}

/* 규칙 탭 */
function sfRenderRule(){const S=sfSetOf(SF.stn),Ss=sfSets(),can=myRole()==='A',dis=can?'':'disabled';let g='';
  let h=`<div class="fields"><label class="fld"><span>${esc(SF.stn)} 지점 규칙 세트</span><select id="sfSetSel" ${sfCan(SF.stn)?'':'disabled'}>${Object.values(Ss).map(x=>`<option value="${esc(x.id)}"${x.id===S.id?' selected':''}>${esc(x.nm)}</option>`).join('')}</select></label>
    ${can?`<button class="btn" id="sfSetCopy">이 세트 복사해 새로 만들기</button><button class="btn" id="sfSetReset">${S.base==='JP'?'일본':'한국'} 기본값으로 되돌리기</button>`:''}<span class="msg" id="sfRuleMsg"></span></div>
    <p class="msg">「차단」은 확정을 막고 칸을 빨갛게, 「경고」는 노랗게 표시만, 「끔」은 점검하지 않습니다. 법 기준은 변경될 수 있으니 회사 취업규칙 · 노무사(일본은 社労士) 확인 후 값을 맞추세요. 규칙은 관리자만 수정합니다.</p>
    <label class="fld"><span>세트 이름</span><input id="sfSetNm2" value="${esc(S.nm)}" style="width:240px" ${dis}></label>
    <div class="sfscr"><table class="slt sfrl"><tr><th>항목</th><th>점검</th><th>값</th><th>설명</th></tr>`;
  for(const x of SF_RULES){if(x.g!==g){g=x.g;h+=`<tr class="sfrg"><td colspan="4">${esc(g)}</td></tr>`;}const r=sfRule(S,x.k);
    h+=`<tr data-rk="${x.k}"><td class="l"><b>${esc(x.n)}</b></td><td class="c">${x.t==='k'?`<select data-rm ${dis}><option value="B"${r.m==='B'?' selected':''}>차단</option><option value="W"${r.m==='W'?' selected':''}>경고</option><option value="O"${r.m==='O'?' selected':''}>끔</option></select>`:x.t==='g'?`<label><input type="checkbox" data-rg ${+r.v?'checked':''} ${dis}> 사용</label>`:''}</td>
      <td class="c">${x.t==='g'||(x.t==='k'&&!x.u)?'':`<input type="number" data-rv value="${r.v}" step="0.5" style="width:64px" ${dis}> <small>${esc(x.u||'')}</small>`}</td><td class="l"><small>${esc(x.d)}</small></td></tr>`;}
  h+=`</table></div><label class="fld fgrow sfhol"><span>공휴일(쉼표로 구분, YYYY-MM-DD) — 근무표 머리에 빨갛게 표시, 「공휴일 근무를 휴일근로로 계산」이 켜져 있으면 휴일근로로 계산</span><textarea id="sfHol" rows="3" ${dis}>${esc(S.hol||'')}</textarea></label>`;
  $('sf-rule').innerHTML=h;}
function sfSetSave(fn){const S=JSON.parse(JSON.stringify(sfSetOf(SF.stn)));fn(S);sfPut('set|'+S.id,S);sfFlash('sfRuleMsg','저장했습니다.');}
function sfRuleChange(el){const tr=el.closest('[data-rk]');if(el.id==='sfSetSel'){const c=JSON.parse(JSON.stringify(sfRec('cfg')||{}));c.stnSet=c.stnSet||{};c.stnSet[SF.stn]=el.value;sfPut('cfg',c);sfRender();return;}
  if(el.id==='sfHol'){sfSetSave(S=>{S.hol=el.value.split(/[\s,]+/).filter(x=>/^\d{4}-\d\d-\d\d$/.test(x)).join(',');});return;}
  if(el.id==='sfSetNm2'){sfSetSave(S=>{S.nm=el.value.trim()||S.nm;});sfRender();return;}
  if(!tr)return;const k=tr.dataset.rk;sfSetSave(S=>{const r=S.r[k]=Object.assign({},sfRule(S,k));if(el.hasAttribute('data-rm'))r.m=el.value;else if(el.hasAttribute('data-rg'))r.v=el.checked?1:0;else r.v=+el.value||0;});}
function sfSetCopy(){const S=sfSetOf(SF.stn),id='C'+Date.now().toString(36),n=JSON.parse(JSON.stringify(S));n.id=id;n.nm=S.nm+' (복사)';sfPut('set|'+id,n);const c=JSON.parse(JSON.stringify(sfRec('cfg')||{}));c.stnSet=c.stnSet||{};c.stnSet[SF.stn]=id;sfPut('cfg',c);sfRender();}
async function sfSetReset(){const S=sfSetOf(SF.stn);if(!(await ask(`「${S.nm}」을 ${S.base==='JP'?'일본':'한국'} 기본값으로 되돌리시겠습니까?`)))return;const d=sfSetDefault(S.base);d.id=S.id;if(S.id!==S.base)d.nm=S.nm;sfPut('set|'+S.id,d);sfRender();}

const SF_SMPNM={jp:['佐藤 陽菜','鈴木 大翔','高橋 結衣','田中 蓮','伊藤 美咲','渡辺 悠斗','山本 さくら','中村 湊','小林 葵','加藤 陽太','吉田 凛','山田 颯','佐々木 芽依','松本 樹','井上 心春','木村 大和','林 七海','清水 蒼'],kr:['김하늘','박서준','이서연','정도윤','최지우','강민준','조수아','윤시우','장하은','임주원','한예린','오지호','서다인','신유찬','권나윤','황도현','안채원','송태윤']};
/* 예시 자료: 운송 패턴 · 직원 18명 · 필요 인원 · 요청 · 이달 근무표(예시) */
function sfSample(){const stn=SF.stn,jp=sfCountry(stn)==='JP';sfPat0();
  const NM=jp?SF_SMPNM.jp:SF_SMPNM.kr;
  const SP=[['카운터','감독',['감독','발권','영어']],['카운터','감독',['감독','발권','위험물','영어']],['카운터','카운터',['감독','발권','영어']],['카운터','카운터',['발권']],['카운터','카운터',['발권','중국어']],['카운터','카운터',['발권','영어']],['카운터','카운터',['발권']],['카운터','카운터',['발권','영어']],
    ['게이트 · 도착','게이트',['감독','영어']],['게이트 · 도착','게이트',['영어']],['게이트 · 도착','감독',['감독','영어']],['게이트 · 도착','게이트',[]],['게이트 · 도착','도착',['영어']],
    ['램프 · 수하물','램프',['램프','위험물']],['램프 · 수하물','램프',['램프']],['램프 · 수하물','램프',['램프']],['램프 · 수하물','램프',['램프','위험물']],['사무','사무',['발권']]];
  const ids=[];SP.forEach((s,i)=>{const id='E'+Date.now().toString(36)+i;ids.push(id);planSave('sft','emp|'+id,{smp:1,id,nm:NM[i],no:(jp?'J':'K')+String(1001+i),stn,dept:s[0],role:s[1],sk:s[2].concat(jp?['일본어']:['한국어']),emp:i===17?'계약':'정규',wh:40,night:i===4||i===12?0:1,early:i===9?0:1,al:[15,12,10,15,8,14,15,11,9,15,6,13,15,10,12,15,14,15][i],wage:0,sx:s[2].includes('위험물')?{'위험물':dstr(dnum(today())+(i===1?140:18))}:undefined,ps:i===9?dstr(dnum(sfAddYm(SF.ym,1)+'-01')+4):i===15?dstr(dnum(today())+300):undefined});});
  const nd={};for(let w=1;w<=8;w++){nd[w]=['','','','','',3,6,6,6,6,5,5,5,5,4,5,5,5,4,3,3,2,1,''];}planSave('sft','need|'+stn,{h:nd,smp:1});
  // 예시 근무표(간단한 자동 배치): 주 2일 휴무를 고르게 돌리고, 날마다 필요 인원이 부족한 시간대를 채우는 근무조를 고름
  const ym=SF.ym,N=sfDays(ym),n0=dnum(ym+'-01'),S=sfSetOf(stn),P=sfPats(),need=nd,a={},rq={};
  const OPT={'카운터':['E1','E2','D1','L1'],'게이트 · 도착':['G1','L2','D1'],'램프 · 수하물':['R1','R2'],'사무':['D1','T1']};
  const X={};for(const c in P)X[c]=sfPatCalc(P[c],S);
  const emps=SP.map((s,i)=>({id:ids[i],i,dept:s[0],sup:s[2].includes('감독'),night:!(i===4||i===12),early:i!==9}));
  for(const e of emps)a[e.id]={};
  const OFF={};for(const e of emps){const s=new Set();for(let d=1;d<=N;d++){const w=(isoDow(n0+d-1)-1+7-(e.i*3)%7)%7;if(w>=5)s.add(d);}const tg=N-Math.round(40*N/7/8);const L=[...s].sort((x,y)=>y-x);
    for(const d of L){if(s.size<=tg)break;const wk=[...s].filter(q=>Math.abs(q-d)<=1);if(wk.length>=2)s.delete(d);}OFF[e.id]=s;}
  const offDay=(e,d)=>OFF[e.id].has(d);
  for(let d=1;d<=N;d++){const cov=new Array(48).fill(0),sv=new Array(48).fill(0),H=need[isoDow(n0+d-1)]||[];
    const work=emps.filter(e=>!offDay(e,d)).sort((x,y)=>(y.sup-x.sup));
    for(const e of emps)if(offDay(e,d))a[e.id][d]='휴';
    for(const e of work){const opts=e.sup?['S1','S2','S3']:OPT[e.dept];let best=null,bv=-1e9;const pv=a[e.id][d-1],px=pv&&X[pv];
      for(const c of opts){const x=X[c];if(!x||x.s==null)continue;if(!e.early&&x.s<sfRv(S,'eH')*60)continue;if(!e.night&&(x.x||x.night>=120))continue;   // 야간 불가 직원에게 야간 근무조를 주지 않음(3.26.6)
        if(px&&px.s!=null&&(x.s+1440)-px.e<11*60)continue;if(x.s<sfRv(S,'eH')*60){let k=0;for(let q=d-1;q>=d-3;q--){const z=X[a[e.id][q]];if(z&&z.s!=null&&z.s<sfRv(S,'eH')*60)k++;else break;}if(k>=3)continue;}let v=0;
        for(let i=0;i<48;i++){const m=i*30;if(sfAt(x,m)){const nd=+H[Math.floor(i/2)]||0;v+=cov[i]<nd?3:-.4;if(e.sup&&sv[i]===0)v+=4;}}
        if(c===pv)v+=1;if(v>bv){bv=v;best=c;}}
      best=best||opts[0];a[e.id][d]=best;const x=X[best];for(let i=0;i<48;i++){const m=i*30;if(sfAt(x,m)){cov[i]++;if(e.sup)sv[i]++;}}}}
  // 다듬기: 부족한 시간대 · 감독자 빈 시간이 줄어드는 쪽으로 근무조를 바꿔 봄(근무 간격 11시간 · 이른 근무 연속 지킴)
  const eH=sfRv(S,'eH')*60,okAt=(e,d,c)=>{const x=X[c],p=X[a[e.id][d-1]],q=X[a[e.id][d+1]];if(!e.early&&x.s<eH)return false;if(!e.night&&(x.x||x.night>=120))return false;if(p&&p.s!=null&&x.s+1440-p.e<660)return false;if(q&&q.s!=null&&q.s+1440-x.e<660)return false;
    if(x.s<eH){let k=1;for(let z=d-1;z>=1;z--){const y=X[a[e.id][z]];if(y&&y.s!=null&&y.s<eH)k++;else break;}for(let z=d+1;z<=N;z++){const y=X[a[e.id][z]];if(y&&y.s!=null&&y.s<eH)k++;else break;}if(k>3)return false;}return true;};
  const cost=d=>{const cov=new Array(48).fill(0),sv=new Array(48).fill(0),H=need[isoDow(n0+d-1)]||[];for(const e of emps){const x=X[a[e.id][d]];if(!x||x.s==null)continue;for(let i=0;i<48;i++){const m=i*30;if(sfAt(x,m)){cov[i]++;if(e.sup)sv[i]++;}}}
    let c=0;for(let i=0;i<48;i++){const nd=+H[Math.floor(i/2)]||0;c+=Math.max(0,nd-cov[i])*3;if(cov[i]>0&&!sv[i])c+=2;}return c;};
  for(let pass=0;pass<3;pass++)for(let d=1;d<=N;d++){let base=cost(d);if(!base)continue;for(const e of emps){const cur=a[e.id][d];if(!X[cur]||X[cur].s==null)continue;
      for(const c of (e.sup?['S1','S2','S3']:OPT[e.dept])){if(c===cur||!okAt(e,d,c))continue;a[e.id][d]=c;const v=cost(d);if(v<base){base=v;break;}a[e.id][d]=cur;}if(!base)break;}}
  // 요청 예시: 휴무일에 「필수 휴무」, 근무일 하루를 「연차」로(반영됨)
  emps.forEach(e=>{if(e.i%4)return;const o=a[e.id];let off=0,wk=0;for(let d=3;d<=N;d++){if(!off&&o[d]==='휴'){off=d;}if(!wk&&o[d]!=='휴'&&d>off+3&&off){wk=d;}}const r={d:{}};if(off)r.d[off]={t:'O',must:1};if(wk){r.d[wk]={t:'L',must:1};o[wk]='연';}rq[e.id]=r;});
  // 희망 요청 예시(반영 여부와 관계없이 넣음): 주말 희망 휴무 · 희망 근무조
  emps.forEach(e=>{const r=rq[e.id]=rq[e.id]||{d:{}};if(e.i%4===1){let k=0;for(let d=8;d<=N&&k<2;d++)if(isoDow(n0+d-1)>=6&&!r.d[d]&&(d+e.i)%3===0){r.d[d]={t:'O',must:0};k++;}}
    else if(e.i%4===2){const c=(e.sup?['S2','S3']:OPT[e.dept])[e.i%2],d=10+e.i;if(c&&d<=N&&!r.d[d])r.d[d]={t:'S',c};}});
  for(const id in rq)planSave('sft','req|'+ym+'|'+id,Object.assign(rq[id],{smp:1}));planSave('sft','ros|'+ym+'|'+stn,{a,lk:{},st:'D',smp:1});dirty();}

function sfStats(){const S=sfSetOf(SF.stn),P=sfPats(),hol=sfHolSet(S),E=sfEmps(SF.stn,''),c={},ex={};const V=[];for(const e of E)V.push(...sfEval(e,SF.ym,S,P,hol).v.map(v=>Object.assign({nm:e.nm},v)));V.push(...sfCover(E,SF.ym,S,P,hol,SF.stn).v);for(const v of V){c[v.k]=(c[v.k]||0)+1;if(!ex[v.k])ex[v.k]=(v.nm||'지점')+' '+v.d+'일 '+v.msg;}return {c,ex};}
window.sfStats=sfStats;

// 예시 자료 삭제: 예시 직원 · 그 직원의 근무표 칸 · 요청 · 예시 필요 인원(지점), 원하면 예시 근무 패턴도
const sfIsSmp=e=>!!(e&&(e.smp||((SF_SMPNM.jp.includes(e.nm)||SF_SMPNM.kr.includes(e.nm))&&/^[JK]1\d{3}$/.test(e.no||''))));
function sfHasSmp(stn){return sfAll('emp|').some(e=>e.stn===stn&&sfIsSmp(e));}
async function sfSampleClear(){const stn=SF.stn,E=sfAll('emp|').filter(e=>e.stn===stn&&sfIsSmp(e));if(!E.length){sfFlash('sfMsg','이 지점에는 예시 자료가 없습니다.');return;}
  if(!(await ask(`${stn} 지점의 예시 자료를 삭제하시겠습니까?\n예시 직원 ${E.length}명과 그 직원들의 근무표 칸 · 요청, 예시 필요 인원이 삭제됩니다. 직접 입력한 직원과 그 근무표는 그대로 둡니다.`)))return;
  const ids=new Set(E.map(e=>e.id));
  for(const e of E)planSave('sft','emp|'+e.id,Object.assign({},e,{del:1}));
  for(const k of Object.keys(sfDB())){const r=DB.sft[k];if(!r||r.del)continue;
    if(k.startsWith('req|')&&ids.has(k.split('|')[2]))planSave('sft',k,Object.assign({},r,{del:1}));
    else if(k.startsWith('ros|')&&k.endsWith('|'+stn)){const R=JSON.parse(JSON.stringify(r));R.a=R.a||{};R.lk=R.lk||{};for(const id of ids){delete R.a[id];delete R.lk[id];}delete R.smp;
      if(!Object.keys(R.a).length)planSave('sft',k,{del:1});else planSave('sft',k,R);}
    else if(k==='need|'+stn&&r.smp)planSave('sft',k,Object.assign({},r,{del:1}));}
  dirty();SF.sel=[];SF.undo=[];
  const sp=sfAll('pat|').filter(p=>p.smp||SF_PAT0.some(a=>a[0]===p.c&&a[1]===p.n&&a[4]===p.s&&a[5]===p.e));
  if(sp.length&&!sfAll('emp|').some(e=>sfIsSmp(e))&&(await ask(`예시 근무 패턴 ${sp.length}개(E1 · D1 · 휴 등)도 삭제하시겠습니까?\n「취소」를 누르면 패턴은 남겨 두고 회사 근무 패턴으로 수정해 사용할 수 있습니다.`))){for(const p of sp)planSave('sft','pat|'+p.c,Object.assign({},p,{del:1}));dirty();}
  try{audLog('근무표 예시 자료 삭제',stn);}catch(e){}sfRender();sfFlash('sfMsg','예시 자료를 삭제했습니다.');}
async function sfClearMonth(){const ym=SF.ym,stn=SF.stn,R=sfRos(ym,stn);if(R.st==='F'){sfFlash('sfMsg','확정된 근무표입니다. 「확정 해제」 뒤에 비우세요.');return;}
  const emps=sfEmps(stn,SF.dept);if(!(await ask(`${ym} ${stn}${SF.dept?' '+SF.dept:''} 근무표의 칸을 모두 비우시겠습니까?\n잠근 칸과 요청은 유지됩니다. 「되돌리기」로 되돌릴 수 있습니다.`)))return;
  let n=0;sfEditRos(R=>{for(const e of emps){const a=R.a[e.id]||{},lk=R.lk[e.id]||{};for(const d in a){if(lk[d])continue;delete a[d];n++;}}},'');sfFlash('sfMsg',`${n}칸을 비웠습니다.`);}
/* 이벤트 */
function sfWire(){
  $('sfYm').addEventListener('change',()=>{if($('sfYm').value){SF.ym=$('sfYm').value;SF.sel=[];SF.undo=[];sfRender();}});
  $('sfPrev').addEventListener('click',()=>{SF.ym=sfAddYm(SF.ym,-1);$('sfYm').value=SF.ym;SF.sel=[];sfRender();});
  $('sfNext').addEventListener('click',()=>{SF.ym=sfAddYm(SF.ym,1);$('sfYm').value=SF.ym;SF.sel=[];sfRender();});
  $('sfStn').addEventListener('change',()=>{SF.stn=$('sfStn').value;SF.sel=[];SF.undo=[];sfRender();});
  $('sfDept').addEventListener('change',()=>{SF.dept=$('sfDept').value;SF.sel=[];sfRender();});
  $('sfTab').addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(b){SF.tab=b.dataset.v;sfRender();}});
  $('sfMode').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(!b)return;SF.mode=b.dataset.m;document.querySelectorAll('#sfMode button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));sfRenderRos();});
  $('sfFix').addEventListener('click',sfFixToggle);{const at=$('sfAtt');if(at)at.addEventListener('click',sfToAtt);}$('sfCsv').addEventListener('click',sfCsv);$('sfPrint').addEventListener('click',sfPrint);
  $('sfCopyPrev').addEventListener('click',sfCopyPrev);$('sfClrM').addEventListener('click',sfClearMonth);$('sfSmpClr').addEventListener('click',sfSampleClear);$('sfRepeat').addEventListener('click',sfRepeatWeek);
  $('sfUndo').addEventListener('click',()=>{const u=SF.undo.pop();if(!u){sfFlash('sfMsg','되돌릴 작업이 없습니다.');return;}sfPut(u.k,JSON.parse(u.prev));sfRenderRos();sfFlash('sfMsg','되돌렸습니다.');});
  $('sfPal').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.lock)sfLock();else if(b.dataset.rq!=null)sfSetReq(b.dataset.rq);else if(b.dataset.pc!=null)sfApply(b.dataset.pc);});
  $('sfChk').addEventListener('click',e=>{const f=e.target.closest('[data-vf]');if(f){SF.vf=f.dataset.vf;sfRenderRos();return;}const li=e.target.closest('[data-gd]');if(!li)return;const d=+li.dataset.gd,eid=li.dataset.ge;
    const td=eid?document.querySelector(`#sfTbl tr[data-eid="${eid}"] td[data-d="${d}"]`):document.querySelector(`#sfTbl th[data-col="${d}"]`);if(td){td.scrollIntoView({block:'nearest',inline:'center'});if(eid){SF.sel=[[eid,d]];SF.anchor=[eid,d];sfSelPaint();}td.classList.add('flash');setTimeout(()=>td.classList.remove('flash'),1200);}});
  const g=$('sfGrid');
  g.addEventListener('mousedown',e=>{const td=e.target.closest('td.sfc');if(!td)return;e.preventDefault();const eid=td.parentNode.dataset.eid,d=+td.dataset.d;
    if(e.shiftKey&&SF.anchor)SF.sel=sfSelRect(SF.anchor,[eid,d]);else if(e.ctrlKey||e.metaKey){const i=SF.sel.findIndex(x=>x[0]===eid&&x[1]===d);i>=0?SF.sel.splice(i,1):SF.sel.push([eid,d]);SF.anchor=[eid,d];}
    else{SF.sel=[[eid,d]];SF.anchor=[eid,d];SF.drag=1;}sfSelPaint();g.focus({preventScroll:true});});
  g.addEventListener('mouseover',e=>{if(!SF.drag)return;const td=e.target.closest('td.sfc');if(!td)return;SF.sel=sfSelRect(SF.anchor,[td.parentNode.dataset.eid,+td.dataset.d]);sfSelPaint();});
  document.addEventListener('mouseup',()=>{SF.drag=0;});
  g.addEventListener('click',e=>{if(e.target.closest('#sfSample'))return;});
  // 터치: 누르면 그 칸 선택(여러 칸은 「연속 선택」을 켜고 차례로 누름)
  g.addEventListener('touchend',e=>{const td=e.target.closest('td.sfc');if(!td)return;const eid=td.parentNode.dataset.eid,d=+td.dataset.d;if($('sfMulti').checked){const i=SF.sel.findIndex(x=>x[0]===eid&&x[1]===d);i>=0?SF.sel.splice(i,1):SF.sel.push([eid,d]);}else SF.sel=[[eid,d]];SF.anchor=[eid,d];sfSelPaint();e.preventDefault();},{passive:false});
  g.addEventListener('keydown',e=>{if(SF.tab!=='ros'||!SF.sel.length)return;const P=sfPats();
    if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();SF.mode==='w'?sfApply(''):sfSetReq('');return;}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$('sfUndo').click();return;}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='c'){e.preventDefault();const ids=sfRowIds(),R=sfRos(SF.ym,SF.stn),rows=[...new Set(SF.sel.map(x=>x[0]))].sort((a,b)=>ids.indexOf(a)-ids.indexOf(b)),ds=SF.sel.map(x=>x[1]),d0=Math.min(...ds),d1=Math.max(...ds);SF.clip=rows.map(r=>{const a=(R.a||{})[r]||{},o=[];for(let d=d0;d<=d1;d++)o.push(a[d]||'');return o;});sfFlash('sfMsg',`${rows.length}명 × ${d1-d0+1}일 복사 — 붙여넣을 첫 칸을 선택하고 Ctrl+V`);return;}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='v'){e.preventDefault();if(!SF.clip)return;const ids=sfRowIds(),[eid,d]=SF.sel[0],i0=ids.indexOf(eid),N=sfDays(SF.ym);let n=0;sfEditRos(R=>{SF.clip.forEach((row,ri)=>{const id=ids[i0+ri];if(!id)return;const a=R.a[id]=R.a[id]||{},lk=R.lk[id]||{};row.forEach((c,ci)=>{const dd=d+ci;if(dd>N||lk[dd])return;if(c)a[dd]=c;else delete a[dd];n++;});});},'');sfFlash('sfMsg',`${n}칸 붙여넣었습니다.`);return;}
    const mv={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key];if(mv){e.preventDefault();const ids=sfRowIds(),[eid,d]=SF.sel[SF.sel.length-1],i=Math.max(0,Math.min(ids.length-1,ids.indexOf(eid)+mv[0])),nd=Math.max(1,Math.min(sfDays(SF.ym),d+mv[1]));const nx=[ids[i],nd];
      SF.sel=e.shiftKey&&SF.anchor?sfSelRect(SF.anchor,nx):[nx];if(!e.shiftKey)SF.anchor=nx;sfSelPaint();const td=document.querySelector(`#sfTbl tr[data-eid="${nx[0]}"] td[data-d="${nx[1]}"]`);if(td)td.scrollIntoView({block:'nearest',inline:'nearest'});return;}
    // 코드 입력: 글자를 치면 모아서 일치하는 패턴 코드가 하나면 바로 넣음, Enter로 확정
    if(SF.mode==='w'&&e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){SF.kb=(SF.kb||'')+e.key;clearTimeout(SF.kbT);SF.kbT=setTimeout(()=>{SF.kb='';},1200);const up=SF.kb.toUpperCase(),hit=Object.keys(P).filter(c=>c.toUpperCase().startsWith(up));
      if(hit.length===1&&hit[0].toUpperCase()===up){sfApply(hit[0]);SF.kb='';}else sfFlash('sfMsg',`입력: ${SF.kb}${hit.length?' → '+hit.slice(0,6).join(' · '):' (없는 코드)'}`);e.preventDefault();return;}
    if(e.key==='Enter'&&SF.kb){const hit=Object.keys(P).find(c=>c.toUpperCase()===SF.kb.toUpperCase());if(hit)sfApply(hit);SF.kb='';e.preventDefault();}});
  const sec=$('pSft');
  sec.addEventListener('change',e=>{const el=e.target;if(el.closest('#sf-emp'))sfEmpChange(el);else if(el.closest('#sf-pat'))sfPatChange(el);else if(el.closest('#sf-need'))sfNeedChange(el);else if(el.closest('#sf-rule'))sfRuleChange(el);
    else if(el.id==='sfRqDl'||el.id==='sfRqMx'){const c=JSON.parse(JSON.stringify(sfRec('cfg')||{}));if(el.id==='sfRqDl'){c.reqDl=c.reqDl||{};c.reqDl[SF.stn+'|'+SF.ym]=el.value;}else c.mustMax=+el.value||0;sfPut('cfg',c);sfRenderReq();}});
  sec.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.sx){SF.sx=SF.sx===b.dataset.sx?'':b.dataset.sx;sfRenderEmp();return;}
    if(b.id==='sfEmpAdd')sfEmpAdd();else if(b.dataset.del)sfEmpDel(b.dataset.del);else if(b.id==='sfSample2'){sfSample();SF.tab='ros';sfRender();}
    else if(b.id==='sfPatAdd')sfPatAdd();else if(b.id==='sfPat0'){sfPat0();sfRenderPat();}else if(b.dataset.pdel){const c=b.dataset.pdel,p=sfRec('pat|'+c);if(p)ask(`근무 패턴 ${c}을 삭제하시겠습니까? (이미 입력한 칸은 「없는 코드」로 표시됩니다)`).then(ok=>{if(ok){sfPut('pat|'+c,Object.assign({},p,{del:1}));sfRenderPat();}});}
    else if(b.id==='sfNeedCopy')sfNeedCopy();else if(b.id==='sfSetCopy')sfSetCopy();else if(b.id==='sfSetReset')sfSetReset();else if(b.id==='sfRqGo')sfReqImport();});}

/* 3.76.0 확정 근무표 → E-HR 근태(서버 wk/shift). 날마다 근무 시각(지점 시간대) · 연장 · 야간 · 휴일 분 — 주 단위 · 월 평균(변형) 연장의 나머지는 그 달 마지막 근무일들에 얹음.
   직원은 사번(직원 탭의 사번 = 인사 카드 사번)으로, 없으면 같은 이름으로 찾음. 휴가는 결재에서 오므로 보내지 않음 */
const sfTzOff=(z,ms)=>{try{const P={};new Intl.DateTimeFormat('en-US',{timeZone:z,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(new Date(ms)).forEach(x=>P[x.type]=x.value);return (Date.UTC(+P.year,+P.month-1,+P.day,+P.hour,+P.minute)-Math.floor(ms/6e4)*6e4)/6e4;}catch(e){return 540;}};
/* W537-11: 현지 시각 L(UTC처럼 센 ms)을 실제 UTC로 — 그 시각의 시차로(서머타임 전환일 · 다음 날 종료) */
const sfLocUtc=(z,L)=>{let u=L-sfTzOff(z,L)*6e4;const o2=sfTzOff(z,u);return L-o2*6e4;};
function sfAttRows(ym,stn){const S=sfSetOf(stn),P=sfPats(),hol=sfHolSet(S),n0=dnum(ym+'-01'),N=sfDays(ym),z=(DB.stn[stn]||{}).z||'Asia/Tokyo',out=[];
  for(const e of sfEmps(stn,'')){const ev=sfEval(e,ym,S,P,hol),days=[];for(let d=1;d<=N;d++){const n=n0+d-1,c=sfCode(e,n),p=P[c];if(!p||!SF_WORK(p.k))continue;const x=sfPatCalc(p,S);if(x.s==null)continue;
      const ds=dstr(n),u0=Date.UTC(+ds.slice(0,4),+ds.slice(5,7)-1,+ds.slice(8,10)),q=ev.day[d]||{};days.push({c,k:p.k,s:sfLocUtc(z,u0+x.s*6e4),e:sfLocUtc(z,u0+x.e*6e4),ot:Math.round(q.ot||0),night:Math.round(q.night||0),hol:Math.round(q.hw||0)});}
    let rem=Math.round(ev.tot.ot)-days.reduce((a,x)=>a+x.ot,0);for(let i=days.length-1;i>=0&&rem>0;i--){const add=Math.min(rem,1440-days[i].ot);days[i].ot+=add;rem-=add;}   // 주 단위 · 변형 연장 나머지
    out.push({no:e.no||'',nm:e.nm,days,tot:{w:days.length,ot:days.reduce((a,x)=>a+x.ot,0),night:days.reduce((a,x)=>a+x.night,0),hol:days.reduce((a,x)=>a+x.hol,0)}});}
  return out;}
async function sfToAtt(){const ym=SF.ym,stn=SF.stn,R=sfRos(ym,stn);if(R.st!=='F'){sfFlash('sfMsg','확정한 근무표만 근태로 보낼 수 있습니다.');return;}if(typeof gApi!=='function'){sfFlash('sfMsg','E-HR에 로그인한 후 보낼 수 있습니다.');return;}
  const L=sfAttRows(ym,stn),h=m=>Math.round(m/6)/10;if(!L.length){sfFlash('sfMsg','보낼 직원이 없습니다.');return;}const T=L.reduce((a,x)=>({ot:a.ot+x.tot.ot,night:a.night+x.tot.night,hol:a.hol+x.tot.hol}),{ot:0,night:0,hol:0});
  if(!await ask(`${stn} ${ym} 확정 근무표를 E-HR 근태로 보냅니다(${L.length}명 · 연장 ${h(T.ot)}시간 · 야간 ${h(T.night)}시간 · 휴일 ${h(T.hol)}시간). 해당 직원의 이 지점 근무는 이번 내용으로 바뀌고, 근태 마감 후 급여의 연장 · 야간 · 휴일 시간으로 반영됩니다.`))return;
  const b=$('sfAtt');b.disabled=true;const A={sent:[],miss:[],deny:[],bad:[],diff:[]};let err='';try{for(let i=0;i<L.length;i+=40){const r=await gApi('POST','wk/shift',{ym,stn,rows:L.slice(i,i+40).map(x=>({no:x.no,nm:x.nm,days:x.days}))});if(!r.ok){err=r.err||'보내지 못했습니다.';break;}for(const k of Object.keys(A))A[k].push(...(r[k]||[]));}}finally{b.disabled=false;}
  if(err){noticeMsg(err,1);return;}try{audLog('근무표 → 근태',`${stn} ${ym} ${A.sent.length}명`);}catch(e){}
  const nD=A.sent.filter(x=>x.del).length;noticeMsg(`${A.sent.length-nD}명 근무를 근태로 보냈습니다.${nD?` 근무가 없는 ${nD}명은 이전에 보낸 근무를 삭제했습니다.`:''}${A.miss.length?` E-HR에서 찾지 못한 ${A.miss.length}명(${A.miss.slice(0,5).join(', ')}${A.miss.length>5?' 등':''}) — 직원 탭의 사번을 인사 카드 사번과 맞춰 주세요.`:''}${A.diff.length?` 사번은 같지만 이름이 다른 ${A.diff.length}명(${A.diff.slice(0,5).map(x=>`${x.no} ${x.nm} / E-HR ${x.hr}`).join(', ')}${A.diff.length>5?' 등':''})은 반영하지 않았습니다. 사번을 확인해 주세요.`:''}${A.deny.length?` 근태 권한이 없는 ${A.deny.length}명은 제외했습니다.`:''}${A.bad.length?` 확인 필요: ${A.bad.slice(0,3).join(' · ')}`:''}`,A.miss.length||A.diff.length||A.deny.length||A.bad.length?1:0);}
window.__sf={sfLocUtc,sfTzOff,sfAttRows,sfToAtt,sfRos,sfPut,sfEval,sfSetOf,sfPats,sfHolSet,sfEmps,sfDspBad,sfDspMsg,sfaModel,sfaCheck,sfRule};
