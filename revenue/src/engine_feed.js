/* SkyDesk Revenue — 자료 업로드(v0.6): 탑승 구간 추출 양식의 가상 파일 생성 · 읽기(변환) · 오류 검사 · 집계 · 장부 대조
   양식: 예약 · 발권 시스템(PSS)의 탑승 구간 추출 보고서 — 머리말 5줄 + 열 이름 1줄 + 자료(한 줄 = 승객 1명의 구간 1개), 45개 열.
   원칙 ① 내보내는 값은 전부 가상 자료 ② 이름 · 생년월일 등 개인정보 열은 읽지 않음 ③ 예약번호 · 승객 번호 · 항공권 번호는 중복 · 형식 검사에만 쓰고 보관하지 않음
   열의 의미(운임 수익 · 수수료 · 세금 · 환산율)는 추정이며, 실제 자료에 적용할 때는 원 시스템의 설명서로 확인해야 한다. */
(function(G){
'use strict';
const RV=G.RV;const {AG,ENT,CLS,CUR,POSL,PTC,dstr,dnum,ymOf,ymFirst,ymLast,hash,segInfo,fxOf}=RV;
const COLS=['Aircraft Reg','Month','DepartureDate','FlightNumber','DepartureStation','ArrivalStation','PNR','TicketNumber','BookingDate','Channel','SalesChannel','SalesMethod','CreatedAgentCode','CreatedAgentLocation','CreatedOrganizationCode',
  'SourceAgentCode','SourceAgentLocation','SourceOrganizationCode','SourceOrganizationName','PassengerID','LastName','FirstName','Gender','Pax Title','DOB','Nationality','Seat Number','PaxType','SSRInfant','SSRAmount','FareClass','FareBasisCode',
  'CurrencyCodeBooking','PromotionDetail','DiscountDetail','FlightRevenue','YQ_ChargeAmount','YQ_CurrencyCode','FEE_ChargeAmount','FEE_CurrencyCode','Discount','FarePrice','PromotionDiscount','TravelFee','ConversionRate'];
const VMARK='Liberaura Revenue 가상 자료';
/* 표준 항목: [키, 이름, 필요도(2 필수 · 1 권장 · 0 선택), 같은 뜻의 열 이름(소문자 · 기호 제거), 보관 여부] */
const FSTD=[['dep','출발일',2,['departuredate','flightdate','depdate','출발일','탑승일'],1],['flt','편명',2,['flightnumber','flightno','fltno','flight','편명'],1],['org','출발 공항',2,['departurestation','origin','org','출발지','출발공항'],1],
  ['dst','도착 공항',2,['arrivalstation','destination','dst','도착지','도착공항'],1],['rev','운임 수익',2,['flightrevenue','farerevenue','revenue','fareamount','운임수익','운임'],1],['cur','통화',1,['currencycodebooking','currencycode','currency','통화'],1],
  ['rate','환산율',1,['conversionrate','exchangerate','fxrate','환산율','환율'],1],['yq','유류할증료',0,['yqchargeamount','yq','fuelsurcharge','유류할증료'],1],['fee','부가 · 수수료',0,['feechargeamount','ancillary','부가서비스','수수료'],1],
  ['tax','세금 · 공항료',0,['travelfee','tax','taxes','세금','공항료'],1],['book','예약일',1,['bookingdate','issuedate','예약일','발권일'],1],['chan','판매 경로',0,['saleschannel','channelname','판매경로'],1],['meth','판매 방식',0,['salesmethod','formofpayment','결제수단'],1],
  ['orgn','판매처',0,['sourceorganizationname','agencyname','판매처','대리점'],1],['ptype','승객 유형',0,['paxtype','passengertype','승객유형'],1],['cls','예약 등급',0,['fareclass','bookingclass','rbd','예약등급'],1],
  ['pnr','예약번호',1,['pnr','recordlocator','예약번호'],0],['pid','승객 번호',0,['passengerid','paxid','승객번호'],0],['tkt','항공권 번호',0,['ticketnumber','ticketno','tktno','항공권번호'],0]];
const PII=/^(lastname|firstname|name|paxname|passengername|성명|이름|성|dob|dateofbirth|birthdate|birth|생년월일|gender|sex|성별|paxtitle|title|nationality|국적|seatnumber|seat|좌석|passport|passportno|여권|여권번호|phone|mobile|전화|전화번호|email|이메일|address|주소)$/;
const norm=s=>String(s||'').toLowerCase().replace(/[\s_.\-:()/]/g,'');
const ISSN={req:'필수 값 누락',date:'날짜 형식 오류',stn:'공항 코드 형식 오류',num:'금액 형식 오류',dup:'중복 행',sci:'항공권 번호가 지수 표기로 저장됨',neg:'음수 운임 수익',per:'조회 기간 밖의 출발일',cur:'통화 · 환산율 누락'};
const ISSH={req:1,date:1,stn:1,num:1,dup:1};     // 분석에서 제외하는 오류(그 외는 경고 — 분석에 포함)
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const CHN=['Direct Web','Direct App','Call Center','Ticket Office','Travel Agency','API Partner','GSA','Interline'],LOC={KR:'SEL',JP:'TYO',CN:'SHA',TH:'BKK',VN:'DAD',SG:'SIN',AU:'SYD',US:'LAX',DE:'FRA',FR:'PAR'};
const chanOf=a=>a.id==='WEB'?1:a.id==='APP'?2:a.id==='CTR'?3:a.t==='D'?4:a.t==='B'?5:a.t==='A'?6:a.t==='G'?7:8;
const methOf=e=>{const id=ENT[e].id;return id==='CASH'?'CASH':id==='GV'?'VCHR':id==='CARD'||id==='EASY'||id==='PG'?'CARD':id==='API'?'INV':id==='GSA'?'GSA':id==='ICH'?'ICH':'BSP';};
const p2=n=>String(n).padStart(2,'0');
const amt=v=>{const neg=v<0,a=Math.abs(v),int=Math.floor(a+1e-9),fr=Math.round((a-int)*100);let s=String(int).replace(/\B(?=(\d{3})+$)/g,',');if(fr)s+='.'+p2(fr);return (neg?'-':'')+s;};
const cell=v=>{v=String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;};

/* 가상 파일 내보내기: 출발일이 [from, to]인 자사 운항 구간. 환불 · 노쇼 구간은 제외(탑승 또는 예약 상태만). 덩어리(문자열) 단위로 넘겨 큰 파일도 메모리에 한꺼번에 올리지 않음.
   o.bad = 검사 시연용 오류를 일정 간격으로 넣음. 반환 { rows, bad:{…} } */
function feedExport(D,o,emit){const from=o.from,to=o.to,T=D.T,st={rows:0,bad:{req:0,date:0,dup:0,sci:0,neg:0,num:0}};let buf=[];const flush=()=>{if(buf.length){emit(buf.join(''));buf=[];}};
  buf.push('Flight Start Date:,'+dstr(from)+'\r\n','Flight End Date:,'+dstr(to)+'\r\n','Remark:,'+cell(VMARK+'(벨라에어) — 실제 승객 · 판매 자료가 아닙니다')+'\r\n','\r\n','\r\n',COLS.map(cell).join(',')+'\r\n');
  const y0=+dstr(T).slice(0,4);
  for(let i=0;i<D.n;i++){const nc=D.nc[i],h=RV.halfOf(D,i),ns=D.ns[i],a=AG[D.ag[i]],pos=POSL[D.pos[i]],cu=D.cur[i],fx=cu?fxOf(cu,ymOf(D.iss[i])):1,hp=hash(D.pk[i]);let base=null;
    for(let k=0;k<nc;k++){const sg=D.sg[k][i];if(sg>=100)continue;const day=D.dd[k][i];if(day<from||day>to)continue;
      if(D.rf[i]&&(D.rfs[i]===1||k>=h))continue;if(ns&&(ns===1||k>=h)&&D.dd[ns===1?0:h][i]<T)continue;
      if(!base){const nm=RV.paxName(D,i).split('/'),male=(hp>>>5)&1,pt=D.pt[i],dn=RV.docNo(D,i),ch=chanOf(a),ac=a.id+'-AGT'+(1+hp%3),iss=D.iss[i];
        base={pnr:RV.pnrCode(D.pnr[i]),tk:/^\d{3}-\d{10}$/.test(dn)?dn.replace('-',''):'',bk:dstr(iss)+' '+((hp>>>9)%24)+':'+p2((hp>>>14)%60),ch,ac,loc:LOC[pos]||'SEL',nm,male,pt,
          dob:(y0-D.age[i])+'-'+p2(1+(hp>>>3)%12)+'-'+p2(1+(hp>>>7)%28),pid:1000000+hp%9000000,cl:CLS[D.ci[i]].c,pr:D.au[i]&&D.AUTH[D.au[i]]?D.AUTH[D.au[i]].nm:'',me:methOf(D.ent[i])};}
      const g=segInfo(sg),lv=v=>cu?Math.round(v/fx*100)/100:v,hs=hash(D.pk[i]*7+k+day),f=lv(D.ff[k][i]+(D.adc[i]&&k===(D.cgk[i]===1?0:h)?D.adc[i]:0)),q=lv(D.qq[k][i]),an=lv(D.aa[k][i]),tx=lv(D.tt[k][i]),c=CUR[cu];
      const r=['VLA7'+p2(hash(sg*131+day)%40),MON[+dstr(day).slice(5,7)-1],dstr(day),String(g.flt),g.org,g.dst,base.pnr,base.tk,base.bk,base.ch,CHN[base.ch-1],base.me,base.ac,base.loc,a.id,base.ac,base.loc,a.id,a.nm,base.pid,base.nm[0],base.nm[1]||'',
        base.male?'M':'F',base.pt===0?(base.male?'MR':'MS'):base.pt===1?(base.male?'MSTR':'MISS'):'INF',base.dob,pos,(1+hs%32)+'ABCDEF'[(hs>>>6)%6],PTC[base.pt],'0','0',base.cl,base.cl+(D.ow[i]?'OW':'RT')+(base.pr?'P':'')+'VA',c,base.pr,'',
        amt(f),amt(q),c,amt(an),c,'0',amt(f),'0',amt(tx),cu?String(fx):'1'];
      st.rows++;
      if(o.bad){const n=st.rows;      // 검사 시연용 오류(행 번호 기준으로 일정하게 넣음)
        if(n%9001===0){r[4]='';st.bad.req++;}else if(n%7919===0){r[2]='2026/13/45';st.bad.date++;}else if(n%6101===0){r[35]='N/A';st.bad.num++;}else if(n%5003===0&&f>0){r[35]='-'+r[35];r[41]=r[35];st.bad.neg++;}
        else if(n%3331===0){buf.push(r.map(cell).join(',')+'\r\n');st.rows++;st.bad.dup++;}
        if(r[7]&&n%47===0){const e=Number(r[7]).toExponential(5).split('e+');r[7]=e[0]+'E+'+e[1];st.bad.sci++;}}
      buf.push(r.map(cell).join(',')+'\r\n');if(buf.length>=2000)flush();}}
  flush();return st;}
/* 내보낼 행 수(기간별 안내용) */
function feedCount(D,from,to){let n=0;const T=D.T;for(let i=0;i<D.n;i++){const nc=D.nc[i],h=RV.halfOf(D,i),ns=D.ns[i];for(let k=0;k<nc;k++){if(D.sg[k][i]>=100)continue;const day=D.dd[k][i];if(day<from||day>to)continue;
  if(D.rf[i]&&(D.rfs[i]===1||k>=h))continue;if(ns&&(ns===1||k>=h)&&D.dd[ns===1?0:h][i]<T)continue;n++;}}return n;}

const pDay=s=>{const m=/^(\d{4})[-/.]?(\d{1,2})[-/.]?(\d{1,2})(?:[ T].*)?$/.exec(s);if(!m)return 0;const y=+m[1],mo=+m[2],d=+m[3];if(mo<1||mo>12||d<1||d>31||y<1990||y>2100)return 0;const t=y+'-'+p2(mo)+'-'+p2(d),n=dnum(t);return dstr(n)===t?n:0;};
const pNum=s=>{if(s==='')return 0;const t=s.replace(/[,\s]/g,'');return /^-?\d+(\.\d+)?$/.test(t)?+t:NaN;};
const sh=(s,seed)=>{let h=seed>>>0;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),0x01000193)>>>0;return h;};
class Dict{constructor(){this.m=new Map();this.l=[];}id(v){let x=this.m.get(v);if(x===undefined){x=this.l.length;this.l.push(v);this.m.set(v,x);}return x;}}
const grow=(a,n)=>{const b=new a.constructor(n);b.set(a);return b;};

/* 읽기(변환): push(text)로 덩어리를 차례로 넣고 end()로 마침. o.T = 기준일(탑승 / 예약 구분), o.map = 열 매칭 지정 {표준 항목: 열 번호}.
   결과 F = { meta, n, 열별 배열(dep, book, rt, fl, ch, me, og, pt, cl, cu, rev, yq, fee, tax), dict, iss, tol(월별 환산 반올림 허용액) } */
function feedParser(o){o=o||{};const T=o.T||0;let rem='',rowNo=0,head=null,map=null,cap=4096,n=0,inQ=false;
  const F={meta:{pre:{},cols:[],map:{},auto:{},pii:[],unused:[],virtual:false,from:0,to:0,lines:0,skip:0,empty:0},n:0,dep:new Int32Array(cap),book:new Int32Array(cap),rt:new Uint16Array(cap),fl:new Uint16Array(cap),ch:new Uint8Array(cap),me:new Uint8Array(cap),og:new Uint16Array(cap),
    pt:new Uint8Array(cap),cl:new Uint8Array(cap),cu:new Uint8Array(cap),rev:new Float64Array(cap),yq:new Float64Array(cap),fee:new Float64Array(cap),tax:new Float64Array(cap),iss:{},tol:{}};
  const DK=['rt','fl','ch','me','og','pt','cl','cu'],dict={};DK.forEach(k=>dict[k]=new Dict());const AK=['dep','book','rt','fl','ch','me','og','pt','cl','cu','rev','yq','fee','tax'];
  const seen=new Set(),issue=(k,r)=>{const x=F.iss[k]||(F.iss[k]={n:0,rows:[]});x.n++;if(x.rows.length<5)x.rows.push(r);};
  function setHead(f){head=f.map(x=>x.trim());F.meta.cols=head;const nm=head.map(norm),auto={};
    for(const s of FSTD){const j=nm.findIndex((x,c)=>x&&s[3].includes(x)&&!Object.values(auto).includes(c));if(j>=0)auto[s[0]]=j;}
    map=Object.assign({},auto);if(o.map)for(const k in o.map){if(o.map[k]===-1)delete map[k];else if(o.map[k]>=0&&o.map[k]<head.length&&!PII.test(nm[o.map[k]]))map[k]=o.map[k];}
    F.meta.auto=auto;F.meta.map=map;const used=new Set(Object.values(map));F.meta.pii=head.filter((h,c)=>PII.test(nm[c])&&!used.has(c));F.meta.unused=head.filter((h,c)=>h&&!used.has(c)&&!PII.test(nm[c]));}
  function row(f){rowNo++;
    if(!head){const c0=(f[0]||'').trim(),c1=(f[1]||'').trim();if(f.filter(x=>x.trim()).length>=5&&f.map(norm).filter(x=>FSTD.some(s=>s[3].includes(x))).length>=4){setHead(f);return;}
      if(c0){F.meta.pre[c0.replace(/:$/,'')]=c1;if(/start|from|시작/i.test(c0))F.meta.from=pDay(c1);if(/end|종료/i.test(c0))F.meta.to=pDay(c1);if(/(?:Liberaura|SkyDesk) Revenue 가상 자료/.test(c0+c1))F.meta.virtual=true;}
      if(rowNo>40&&!head)throw new Error('NOHEAD');return;}
    let any=false;for(let j=0;j<f.length;j++)if(f[j]!==''){any=true;break;}if(!any){F.meta.empty++;return;}F.meta.lines++;
    const g=k=>{const j=map[k];return j==null||j>=f.length?'':f[j].trim();};let bad=false;
    for(const s of FSTD)if(s[2]===2&&g(s[0])===''){issue('req',rowNo);bad=true;break;}
    let dep=0,book=0,rv=0,yq=0,fe=0,tx=0,rate=1;
    if(!bad){dep=pDay(g('dep'));const bs=g('book');book=bs?pDay(bs):0;if(!dep||(bs&&!book)){issue('date',rowNo);bad=true;}}
    if(!bad&&(!/^[A-Za-z]{3}$/.test(g('org'))||!/^[A-Za-z]{3}$/.test(g('dst')))){issue('stn',rowNo);bad=true;}
    if(!bad){rv=pNum(g('rev'));yq=pNum(g('yq'));fe=pNum(g('fee'));tx=pNum(g('tax'));const rs=g('rate');rate=rs===''?1:pNum(rs);if(isNaN(rv)||isNaN(yq)||isNaN(fe)||isNaN(tx)||isNaN(rate)||rate<=0){issue('num',rowNo);bad=true;}}
    if(!bad&&(map.pnr!=null||map.pid!=null)){const key=g('pnr')+'|'+g('pid')+'|'+g('flt')+'|'+dep+'|'+g('org'),hk=sh(key,2166136261)*2097152+(sh(key,40503)&2097151);if(seen.has(hk)){issue('dup',rowNo);bad=true;}else seen.add(hk);}
    if(bad){F.meta.skip++;return;}
    const tk=g('tkt');if(tk&&/^\d(\.\d+)?E\+\d+$/i.test(tk))issue('sci',rowNo);if(rv<0)issue('neg',rowNo);
    if((F.meta.from&&dep<F.meta.from)||(F.meta.to&&dep>F.meta.to))issue('per',rowNo);
    const cs=g('cur').toUpperCase();if(map.cur!=null&&map.rate!=null&&(cs===''||g('rate')===''))issue('cur',rowNo);
    if(n>=cap){cap*=2;for(const k of AK)F[k]=grow(F[k],cap);}
    F.dep[n]=dep;F.book[n]=book;F.rt[n]=dict.rt.id(g('org').toUpperCase()+'-'+g('dst').toUpperCase());F.fl[n]=dict.fl.id(g('flt'));F.ch[n]=dict.ch.id(g('chan')||'—');F.me[n]=dict.me.id(g('meth')||'—');F.og[n]=dict.og.id(g('orgn')||'—');
    F.pt[n]=dict.pt.id(g('ptype')||'—');F.cl[n]=dict.cl.id(g('cls')||'—');F.cu[n]=dict.cu.id(cs||'—');F.rev[n]=rv*rate;F.yq[n]=yq*rate;F.fee[n]=fe*rate;F.tax[n]=tx*rate;
    if(rate!==1&&dep<T){const m=ymOf(dep);F.tol[m]=(F.tol[m]||0)+rate*.005*((rv?1:0)+(yq?1:0)+(fe?1:0));}
    n++;}
  let fields=[],cur='';
  function push(text){const s=rem+text;let i=0,fs=0;const L=s.length;rem='';
    while(i<L){const c=s.charCodeAt(i);
      if(inQ){if(c===34){if(s.charCodeAt(i+1)===34){cur+=s.slice(fs,i)+'"';i+=2;fs=i;continue;}if(i+1>=L){break;}cur+=s.slice(fs,i);inQ=false;i++;fs=i;continue;}i++;continue;}
      if(c===34&&i===fs&&cur===''){inQ=true;i++;fs=i;continue;}
      if(c===44){fields.push(cur+s.slice(fs,i));cur='';i++;fs=i;continue;}
      if(c===10||c===13){if(c===13&&i+1>=L){break;}fields.push(cur+s.slice(fs,i));cur='';if(c===13&&s.charCodeAt(i+1)===10)i++;i++;fs=i;row(fields);fields=[];continue;}
      i++;}
    if(i<L||fs<L){if(inQ){cur+=s.slice(fs,i);rem=s.slice(i);}else rem=s.slice(fs);}}
  function end(){if(rem!==''||cur!==''||fields.length){const t=rem;rem='';if(inQ){cur+=t.replace(/"$/,'');inQ=false;fields.push(cur);}else fields.push(cur+t.replace(/\r$/,''));cur='';row(fields);fields=[];}
    if(!head)throw new Error('NOHEAD');F.n=n;for(const k of AK)F[k]=F[k].slice(0,n);F.dict={};DK.forEach(k=>F.dict[k]=dict[k].l);
    F.meta.miss=FSTD.filter(s=>s[2]===2&&map[s[0]]==null).map(s=>s[1]);F.meta.missRec=FSTD.filter(s=>s[2]===1&&map[s[0]]==null).map(s=>s[1]);
    let lo=0,hi=0;for(let i=0;i<n;i++){const d=F.dep[i];if(!lo||d<lo)lo=d;if(d>hi)hi=d;}F.meta.lo=lo;F.meta.hi=hi;return F;}
  return {push,end,F};}

/* 집계: m = 월(없으면 전체). 탑승(출발일 < 기준일)과 예약(이후)을 구분 */
function feedStats(F,T,m){const first=m?ymFirst(m):-1e9,last=m?ymLast(m):1e9,mk=()=>({n:0,rev:0,yq:0,fee:0,tax:0});
  const S={tot:mk(),fl:mk(),bk:mk(),month:new Map(),rt:new Map(),ch:new Map(),me:new Map(),og:new Map(),pt:new Map(),cl:new Map(),cu:new Map(),lead:[0,0,0,0,0],flights:new Set()};
  const add=(o,i)=>{o.n++;o.rev+=F.rev[i];o.yq+=F.yq[i];o.fee+=F.fee[i];o.tax+=F.tax[i];},grp=(M,k,i)=>{let o=M.get(k);if(!o){o=mk();M.set(k,o);}add(o,i);};
  for(let i=0;i<F.n;i++){const d=F.dep[i],ym=ymOf(d);let mo=S.month.get(ym);if(!mo){mo={m:ym,fl:mk(),bk:mk()};S.month.set(ym,mo);}add(d<T?mo.fl:mo.bk,i);
    if(d<first||d>last)continue;add(S.tot,i);add(d<T?S.fl:S.bk,i);grp(S.rt,F.rt[i],i);grp(S.ch,F.ch[i],i);grp(S.me,F.me[i],i);grp(S.og,F.og[i],i);grp(S.pt,F.pt[i],i);grp(S.cl,F.cl[i],i);grp(S.cu,F.cu[i],i);S.flights.add(F.fl[i]*100000+(d%100000));
    const b=F.book[i];if(!b)S.lead[4]++;else{const g=d-b;S.lead[g<=7?0:g<=30?1:g<=90?2:3]++;}}
  S.months=[...S.month.values()].sort((a,b)=>a.m-b.m);const top=(M,dn)=>[...M.entries()].map(([k,v])=>Object.assign({k:dn[k]},v)).sort((a,b)=>b.rev-a.rev);
  for(const k of ['rt','ch','me','og','pt','cl','cu'])S[k+'L']=top(S[k],F.dict[k]);S.nf=S.flights.size;return S;}

/* 장부 대조(가상 파일일 때): 월별 탑승분 — 파일의 운임 · 유류할증료 · 부가서비스를 장부의 탑승 수익과 비교. 환산 반올림 허용액 이내면 일치 */
function feedRecon(D,L,F){const T=D.T,out=[],st=feedStats(F,T),lo=F.meta.from||F.meta.lo,hi=F.meta.to||F.meta.hi;
  for(const mo of st.months){const m=mo.m;if(!mo.fl.n)continue;const lg={n:0,f:0,q:0,a:0};for(const [k,v] of L.rev){if(Math.floor(k/100)!==m)continue;lg.n+=v.pax;lg.f+=v.f;lg.q+=v.q;lg.a+=v.a;}
    const part=lo>ymFirst(m)||hi<Math.min(ymLast(m),T-1),fa=mo.fl.rev+mo.fl.yq+mo.fl.fee,la=lg.f+lg.q+lg.a,tol=Math.ceil((F.tol[m]||0)+1);
    out.push({m,part,fn:mo.fl.n,ln:lg.n,fa,la,d:fa-la,dn:mo.fl.n-lg.n,tol,ok:!part&&mo.fl.n===lg.n&&Math.abs(fa-la)<=tol});}
  return out;}
Object.assign(RV,{feedExport,feedCount,feedParser,feedStats,feedRecon,FEED:{COLS,FSTD,ISSN,ISSH,VMARK,PII,norm}});
})(typeof window!=='undefined'?window:globalThis);
