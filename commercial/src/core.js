'use strict';
/* ═════════ 날짜 · 시간대 ═════════ */
const pad=n=>String(n).padStart(2,'0');
const MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],DOW=['SUN','MON','TUE','WED','THU','FRI','SAT'],DOWK=['','월','화','수','목','금','토','일'];
const _dn=new Map(),_ds=new Map();   // 날짜 변환은 수십만 번 불리므로 결과를 기억(3.24.0)
const dnum=s=>{let v=_dn.get(s);if(v!==undefined)return v;const a=String(s).split('-').map(Number);v=Math.round(Date.UTC(a[0],a[1]-1,a[2])/864e5);if(_dn.size>50000)_dn.clear();_dn.set(s,v);return v;};
const dstr=n=>{let v=_ds.get(n);if(v!==undefined)return v;const d=new Date(n*864e5);v=d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate());if(_ds.size>50000)_ds.clear();_ds.set(n,v);return v;};
const isoDow=n=>((n+3)%7+7)%7+1;
const _fmt={},_oz=new Map();
function zoneOff(z,min){
  if(z==null||z==='UTC')return 0;if(typeof z==='number')return z;
  const h=Math.floor(min/60);let M=_oz.get(z);if(!M){M=new Map();_oz.set(z,M);}let v=M.get(h);if(v!==undefined)return v;min=h*60;   // 시간대별 · 시간 단위로 기억(문자열 키 없이)
  try{const f=_fmt[z]||(_fmt[z]=new Intl.DateTimeFormat('en-US',{timeZone:z,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}));
    const p={};for(const x of f.formatToParts(new Date(min*60000)))p[x.type]=x.value;
    v=Math.round(Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute)/60000-min);}catch(e){v=0;}
  if(M.size>200000)M.clear();M.set(h,v);return v;
}
/* 무거운 내장 자료는 필요할 때 받음(웹판: assets/*.js, 파일 하나판: 이미 들어 있음) */
const _lz={};
function needJs(name,ok){if(ok())return Promise.resolve();if(_lz[name])return _lz[name];
  return _lz[name]=new Promise((res,rej)=>{const s=document.createElement('script');s.src='/assets/'+name+'.js?v='+(window.SD_BUILD||'');s.onload=()=>ok()?res():rej(new Error(name+' 자료가 비어 있습니다'));s.onerror=()=>{delete _lz[name];rej(new Error(name+' 자료를 받지 못했습니다. 인터넷 연결을 확인하세요.'));};document.head.appendChild(s);});}
function l2u(z,dn,m){const g=dn*1440+m;let u=g-zoneOff(z,g);u=g-zoneOff(z,u);return u;}
function hm(min,off){const x=((min+off)%1440+1440)%1440;return pad(Math.floor(x/60))+pad(x%60);}
function dtx(min,off){const d=new Date((min+off)*60000);return pad(d.getUTCDate())+MON[d.getUTCMonth()]+' '+hm(min,off);}
function dur(m){const s=m<0?'-':'';m=Math.abs(Math.round(m));return s+Math.floor(m/60)+':'+pad(m%60);}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)/4294967295;}
const hhmm=s=>{s=String(s).replace(':','');return Math.floor(+s/100)*60+(+s%100);};
const mmToClock=m=>pad(Math.floor(m/60))+':'+pad(m%60);

/* ═════════ 기준 자료 ═════════ */
const TYPES={B77W:{name:'B777-300ER',code:'77W',wide:1,seats:368,cab:[40,32,296],own:2},A339:{name:'A330-900',code:'339',wide:1,seats:336,cab:[18,0,318],own:0},A333:{name:'A330-300',code:'333',wide:1,seats:347,cab:[12,0,335],own:5},A332:{name:'A330-200',code:'332',wide:1,seats:246,cab:[18,0,228],own:6},B38M:{name:'B737-8',code:'7M8',wide:0,seats:189,cab:[0,0,189],own:12},B738:{name:'B737-800',code:'738',wide:0,seats:189,cab:[0,0,189],own:26}};
const GROUPS=['B77W','A339','A333','A332','B38M','B738'];
const PTY={NB:'B737',A333:'A330-300',A332:'A330-200',B77W:'B777-300ER',A339:'A330-900'};
const ALT={B77W:['A332','A333','A339'],A333:['A332','A339'],A332:['A333','A339'],A339:['A333','A332'],NB:[]};
const PSEAT={NB:189,A333:347,A332:246,B77W:368,A339:336};
const LOOK=3*1440;
let DB=null;
// 실제 등록부호(옛 임시 번호 → 실제 번호 바꿈표의 순서와 같음)
const REGS={A333:['HL8500','HL8501','HL8502','HL8560','HL8561'],A332:['HL8708','HL8211','HL8212','HL8227','HL8228','HL8276'],
  B38M:['HL8753','HL8754','HL8755','HL8513','HL8514','HL8579','HL8580','HL8581','HL8751','HL8752','HL8769','HL8770'],
  B738:['HL8030','HL8056','HL8067','HL8069','HL8070','HL8086','HL8095','HL8098','HL8220','HL8235','HL8300','HL8306','HL8323','HL8324','HL8326','HL8327','HL8329','HL8354','HL8363','HL8378','HL8379','HL8547','HL8564','HL8565','HL8737','HL8738']};
const REG_MAP=(()=>{const m={};REGS.A333.forEach((r,i)=>m['333-0'+(i+1)]=r);REGS.A332.slice(1).forEach((r,i)=>m['332-0'+(i+2)]=r);REGS.B38M.slice(3,9).forEach((r,i)=>m['7M8-'+pad(i+4)]=r);REGS.B738.forEach((r,i)=>m['738-'+pad(i+1)]=r);return m;})();

/* 회사별 기본 자료(3.179.0): 주소로 회사를 정함 — 프로그램은 하나, 자료만 다름. 주소가 회사 목록에 없으면 원래 자료 */
const SD_CO=(()=>{try{const h=String(location.hostname||'');if(/^liberaura-works-vela\./.test(h))return CO_VELA;if(/^(localhost|127\.0\.0\.1)$/.test(h)&&(new URLSearchParams(location.search).get('co')||localStorage.getItem('sdCo'))==='vela'){localStorage.setItem('sdCo','vela');return CO_VELA;}}catch(e){}return null;})();
function defaultDB(){
  const stn={};for(const c in STN0)stn[c]={n:STN0[c][0],z:STN0[c][1],kr:STN0[c][2]?1:0};
  if(SD_CO)for(const sn of ['W26','S27'])SD_CO[sn].forEach(r=>r.split(' ').slice(1,3).forEach(c=>{if(!stn[c]&&APT[c])stn[c]={n:APT[c][0],z:APT[c][1],kr:APT[c][2]?1:0};}));
  const tails=[];const T=(id,type,base,o)=>tails.push(Object.assign({id,type,seats:TYPES[type].seats,cab:TYPES[type].cab.slice(),base},o||{}));
  if(SD_CO)SD_CO.tails.forEach(([id,ty,b])=>T(id,ty,b,{known:1}));else{
  // 트리니티항공 기단 51대(2026-11-29 확인, Flightradar24 · Planespotters 기준) — 좌석은 기종 기본값
  T('HL8707','B77W','ICN',{known:1});T('HL8706','B77W','ICN',{known:1,seats:294,cab:[59,34,201]});
  REGS.A333.forEach(r=>T(r,'A333','ICN',{known:1}));
  REGS.A332.forEach(r=>T(r,'A332','ICN',r==='HL8708'?{known:1,seats:264,cab:[18,0,246]}:{known:1}));
  REGS.B38M.forEach(r=>T(r,'B38M','ICN',{known:1}));
  const bases=['ICN','ICN','ICN','ICN','ICN','ICN','ICN','ICN','ICN','GMP','GMP','GMP','GMP','GMP','TAE','TAE','TAE','TAE','TAE','CJJ','CJJ','CJJ','PUS','PUS','PUS','KWJ'];
  REGS.B738.forEach((r,i)=>T(r,'B738',bases[i],{known:1}));}
  const wide={};for(const k in WIDE_FN)WIDE_FN[k].forEach(n=>wide[n]=k);
  const pats=[];let n=0;
  if(SD_CO)for(const sn of ['W26','S27'])SD_CO[sn].forEach(r=>{const a=r.split(' ');pats.push({id:'P'+(++n),sn,fn:SD_CO.code+a[0],fr:a[1],to:a[2],dep:hhmm(a[3]),arr:hhmm(a[4]),dow:a[5]==='D'?'1234567':a[5],ty:a[6]||'NB',ef:'',et:'',src:'P'});});
  else SCHED_W26.trim().split(/[\n|]/).forEach(r=>{const a=r.trim().split(/\s+/);if(a.length<6)return;
    pats.push({id:'P'+(++n),sn:'W26',fn:'TW'+a[0],fr:a[1],to:a[2],dep:hhmm(a[3]),arr:hhmm(a[4]),dow:a[5]==='D'?'1234567':a[5],ty:wide[+a[0]]||'NB',ef:a[6]&&a[6]!=='-'?a[6]:'',et:a[7]||'',src:'P'});});
  return {ver:2,rev:21,schV:1,seq:n,
    seasons:[{id:'W26',name:'2026/27 동계',from:'2026-10-25',to:'2027-03-27'},{id:'S27',name:'2027 하계',from:'2027-03-28',to:'2027-10-30'}],
    stn,tails,pats,inst:{},blocks:[],vid:{},sales:{},memo:{},grp:{},tgt:{},chx:{},trash:[],adm:{on:0,u:0,users:{}},masterV:0,views:[],
    cfg:{overlap:{on:1},turn:{on:1,nd:30,ni:45,w:60,wl:90},cont:{on:1},curfew:{on:1,list:{GMP:[1380,360],CJU:[1380,360],PUS:[1380,360],TAE:[0,300],FUK:[1320,420],NRT:[0,360],SYD:[1380,360],FRA:[1380,300]}},
      range:{on:1,ri:1,max:400},type:{on:1},seat:{on:1},cabin:{on:1},block:{on:1},avail:{on:1},fdp:{on:1,max:780,rep:60,mb:480},util:{on:1,max:20},mx:{on:0,nb:600,wb:800,avg:11},unas:{on:1},nn:{on:1,days:14},cnt:{io:150,ic:60,do:90,dc:30}},
    ui:{start:'2026-11-27',days:3,tz:'ICN',tmode:'utc',pph:30,fit:1,mode:'rt',view:'ops',metric:'lf',hide:[],fT:null,fR:null,dim:0,focus:0,autoAsg:1,autoProp:1,sample:1,tall:0,grp:'fn',srt:'name',me:'',dev:'',pin:'',autoMaster:1,bkAt:'',thinAt:'',ds:{span:'60',from:'',to:'',stn:'',cat:'',grp:'route',tgItem:'lf'},cxNew:0,en:{stn:'',ty:'',span:14,item:'b',unit:'pct',tyCol:1}}};
}
const stz=c=>(DB.stn[c]||{}).z;
const sOff=(c,min)=>zoneOff(stz(c),min);
const isKR=c=>!!(DB.stn[c]&&DB.stn[c].kr);
const tailById=id=>DB.tails.find(t=>t.id===id);
/* 3.31.0: 제한 시간이 있는 요청 — ms 안에 답이 없으면 취소하고 「시간 초과」 예외. 반환 {ok, status, text}(통신 실패는 예외). 공급 동향 · 시장 분석 · 실시간 운항 공통 */
function netTx(url,ms,opt){const ac=typeof AbortController==='function'?new AbortController():null;let t;
  const lim=new Promise((_,rej)=>{t=setTimeout(()=>{try{if(ac)ac.abort();}catch(e){}rej(new Error('시간 초과'));},ms||20e3);});
  const run=(async()=>{const r=await fetch(url,Object.assign({},opt||{},ac?{signal:ac.signal}:{}));if(!r.ok)return {ok:false,status:r.status,text:''};return {ok:true,status:r.status,text:await r.text()};})();
  run.catch(()=>{});return Promise.race([run,lim]).finally(()=>clearTimeout(t));}
const isObj=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const isWide=ty=>!!(TYPES[ty]&&TYPES[ty].wide);
const typeMatch=(t,ty)=>ty==='NB'?!isWide(t.type):t.type===ty;
const blk=l=>l.arr-l.dep;
const isDom=l=>isKR(l.from)&&isKR(l.to);
function catOf(l){if(isDom(l))return 'dom';const b=l.arr0-l.dep0;return b<240?'reg':b<420?'mid':'lh';}
const tg=l=>l.fn+'/'+l.date.slice(8);
function pseats(l){const t=l.tail0&&tailById(l.tail0);return t?t.seats:PSEAT[l.ty]||189;}
function pcab(l){const t=l.tail0&&tailById(l.tail0);if(t)return t.cab;const k=l.ty==='NB'?'B738':l.ty;return TYPES[k].cab;}
function seatsOf(l){const t=l.tail&&tailById(l.tail);return t?t.seats:pseats(l);}
function minTurn(p,n,t){const C=DB.cfg.turn;if(isWide(t.type))return (n.arr-n.dep)>=360?C.wl:C.w;return (isDom(p)&&isDom(n))?C.nd:C.ni;}
function inCurfew(c,min){const x=DB.cfg.curfew.list[c];if(!x)return false;const m=((min+sOff(c,min))%1440+1440)%1440;return x[0]>x[1]?(m>=x[0]||m<x[1]):(m>=x[0]&&m<x[1]);}
function blockHit(tid,l){for(const b of DB.blocks)if(b.tail===tid&&b.kind!=='STBY'&&l.dep<b.e&&l.arr>b.s)return b;return null;}
function tailAvail(t,l){return !(t.in&&l.date<t.in)&&!(t.out&&l.date>t.out);}

/* ═════════ 편 생성(시즌 스케줄 → 날짜별 편) ═════════ */
function genLegs(a,b){
  const out=[],d0=Math.floor(a/1440)-2,d1=Math.floor(b/1440)+1,sr={};
  DB.seasons.forEach(s=>sr[s.id]=[dnum(s.from),dnum(s.to)]);
  for(const p of allPats()){const s=p.sn==='*'?[-1e9,1e9]:sr[p.sn];if(!s||!DB.stn[p.fr]||!DB.stn[p.to])continue;
    const lo=Math.max(d0,s[0],p.ef?dnum(p.ef):-1e9),hi=Math.min(d1,s[1],p.et?dnum(p.et):1e9),zf=stz(p.fr),zt=stz(p.to);
    for(let d=lo;d<=hi;d++){if(p.dow.indexOf(isoDow(d))<0)continue;
      const sd=l2u(zf,d,p.dep),mn=p.kind==='F'?1:20;let sa=0;for(let k=-1;k<=2;k++){sa=l2u(zt,d+k,p.arr);if(sa>=sd+mn)break;}   /* W546-10: 페리 · 시험 비행은 1분 이상이면 같은 날 도착(정기 · 부정기는 20분 — 날짜 넘김 판단) */
      const date=dstr(d),key=p.fn+'|'+date+'|'+p.fr,st=DB.inst[key]||{},dt=st.dt||0;
      if(sa+dt<=a||sd+dt>=b)continue;
      out.push({id:key,fn:p.fn,from:p.fr,to:p.to,dep0:sd,arr0:sa,dep:sd+dt,arr:sa+dt,tail:st.t||null,tail0:st.t0||null,cnl:!!st.c,ty:p.ty,src:p.src,date,pid:p.id,memo:(DB.memo[key]||{}).m||'',kind:p.kind||'S',fp:p.fp||'',fcc:p.fcc?1:0,cn:p.cn||'',cs:p.cs,camt:p.camt,cst:p.cst||''});}}
  return out.sort((x,y)=>x.dep-y.dep||(x.id<y.id?-1:1));
}
/* ═════════ 변경 기록(되돌리기) ═════════ */
let TX=null;const UNDO=[],REDO=[];
function dryInst(f){const X=TX,I=DB.inst;TX=null;DB.inst={};try{return f();}finally{DB.inst=I;TX=X;}}   /* 3.184.0: 배정을 계산만 하고 자료 · 되돌리기 기록에는 남기지 않음 */
function begin(){TX={inst:{},blocks:JSON.stringify(DB.blocks)};}
function setI(key,patch){if(TX&&!(key in TX.inst))TX.inst[key]=DB.inst[key]?Object.assign({},DB.inst[key]):null;DB.inst[key]=Object.assign(DB.inst[key]||{},patch);}
function end(){if(TX){UNDO.push(TX);if(UNDO.length>100)UNDO.shift();REDO.length=0;TX=null;}}
function swapTx(tx){const inv={inst:{},blocks:JSON.stringify(DB.blocks)};for(const k in tx.inst){inv.inst[k]=DB.inst[k]?Object.assign({},DB.inst[k]):null;if(tx.inst[k]===null)delete DB.inst[k];else DB.inst[k]=tx.inst[k];}DB.blocks=JSON.parse(tx.blocks);return inv;}

/* ═════════ 자동 배정 ═════════ */
function autoAssign(legs){
  const by={};DB.tails.forEach(t=>by[t.id]=[]);
  legs.forEach(l=>{if(l.tail&&by[l.tail])by[l.tail].push(l);});
  let n=0,fail=0;
  /* 3.184.0 이미 배정된 날보다 앞날(지난 날짜로 옮겨 볼 때): 뒤에서 앞으로 이어 붙임 — 앞에서부터 채우면 뒤 편의 출발지와 맞지 않아 대부분 미배정으로 남았음 */
  let m0=1e15;for(const k in by)if(by[k].length&&(m0===1e15||(SD_CO?by[k][0].dep>m0:by[k][0].dep<m0)))m0=by[k][0].dep;
  if(m0<1e15){const B=legs.filter(l=>!l.tail&&!l.cnl&&l.dep<m0).sort((x,y)=>y.arr-x.arr||y.dep-x.dep);
    for(const l of B){let best=null,bs=-1e9;const scan=(ok,gap)=>{for(const t of DB.tails){if(!ok(t)||!tailAvail(t,l))continue;const nx=by[t.id][0];if(nx&&(l.arr+minTurn(l,nx,t)>nx.dep||nx.from!==l.to&&!(gap&&nx.dep-l.arr>=360)))continue;if(blockHit(t.id,l))continue;
        const sc=nx?1e6-(nx.dep-l.arr):(t.base===l.to?500:100);if(sc>bs){bs=sc;best=t;}}};
      scan(t=>typeMatch(t,l.ty));if(!best){const alt=ALT[l.ty]||[];if(alt.length)scan(t=>alt.indexOf(t.type)>=0);}
      if(!best&&SD_CO)scan(t=>typeMatch(t,l.ty),1);   /* 시연 회사: 이어지는 기재가 없으면 6시간 넘게 쉬는 기재에 */
      if(best){l.tail=best.id;if(!l.tail0)l.tail0=best.id;by[best.id].unshift(l);setI(l.id,{t:best.id,t0:l.tail0});n++;}}}
  for(const l of legs){if(l.tail||l.cnl)continue;let best=null,bs=-1e9;
    const scan=ok=>{for(const t of DB.tails){if(!ok(t)||!tailAvail(t,l))continue;const arr=by[t.id];let i=arr.length;while(i>0&&arr[i-1].dep>l.dep)i--;const p=arr[i-1],nx=arr[i];
      if(p&&(p.to!==l.from||p.arr+minTurn(p,l,t)>l.dep))continue;if(nx&&(nx.from!==l.to||l.arr+minTurn(l,nx,t)>nx.dep))continue;if(blockHit(t.id,l))continue;
      const sc=p?1e6-(l.dep-p.arr):(t.base===l.from?500:100)-(nx?50:0);if(sc>bs){bs=sc;best=t;}}};
    scan(t=>typeMatch(t,l.ty));if(!best){const alt=ALT[l.ty]||[];if(alt.length)scan(t=>alt.indexOf(t.type)>=0);}
    if(best){l.tail=best.id;if(!l.tail0)l.tail0=best.id;const arr=by[best.id];let i=arr.length;while(i>0&&arr[i-1].dep>l.dep)i--;arr.splice(i,0,l);setI(l.id,{t:best.id,t0:l.tail0});n++;}else fail++;}
  return {n,fail};
}
/* ═════════ 영업 자료 ═════════ */
const SF=['b','j','w','y','g','wl','tk','fr','rev','anc','dir','agt','con','tg','ly','au','fl','pc','pi','fc','fi','gsh'];const SALESF=SF;   // 3.44.19(S57-03): 화면 쪽(근무표 SF 상태)과 이름이 겹치지 않게 쓰는 이름
/* ── 예시값(v3.5.1): 실제 자료가 없는 편에만. 노선 실력 · 요일 · 계절 · 출발까지 남은 일수(부킹 커브)를 반영해 현실적인 분포가 되게 함 ── */
const tdayN=()=>Math.floor((Date.now()/60000+540)/1440);   // 오늘(한국 기준 날짜 번호)
const SX_MON={1:-.07,2:-.03,3:-.06,4:-.01,5:.03,6:-.03,7:.06,8:.08,9:-.04,10:.04,11:-.06,12:.05};
const SX_X50={dom:14,reg:30,mid:40,lh:60};
function smpFinal(l,yr){const rk=rkOf(l.from,l.to),rs=.76+hash(rk+'rs')*.2,d=dnum(l.date)-(yr?364:0),dt=dstr(d),m=+dt.slice(5,7),md=dt.slice(5),w=isoDow(d),
    dow={1:-.02,2:-.07,3:-.07,4:-.02,5:.06,6:.02,7:.05}[w],hol=(md>='12-20'||md<='01-02')?.07:(md>='07-25'&&md<='08-15')?.05:0,tr=yr?(hash(rk+'tr')-.5)*.04+.07:0;   // 예시는 전년보다 5~9%p 높게(제공용 화면이 마이너스 위주로 보이지 않게, 빌드 3.16.4)
  return Math.min(1.02,Math.max(.5,rs+dow*.6+SX_MON[m]*.6+hol+(hash(l.id+(yr?'y':'')+'n')-.5)*.1-tr));}
function smpCurve(l,x){if(x<=0)return 1;const k=1.4,c=catOf(l),x50=SX_X50[c]*(.8+hash(rkOf(l.from,l.to)+'cv')*.4);return 1/(1+Math.pow(x/x50,k));}
function smpB(l,x,yr){return Math.round(pseats(l)*smpFinal(l,yr)*smpCurve(l,x));}
function smpTg(l){const rk=rkOf(l.from,l.to);return Math.max(65,Math.min(90,Math.round((.76+hash(rk+'rs')*.2-.08)*100/5)*5+[-5,0,0][Math.floor(hash(rk+'tg')*3)]));}
function sampleRec(l){
  const h=x=>hash(l.id+x),cat=catOf(l),ps=pseats(l),cab=pcab(l),t0=tdayN(),dd=dnum(l.date)-t0,x=Math.max(0,dd),fin=smpFinal(l,0),lf=fin*smpCurve(l,x),b=Math.min(Math.round(ps*1.03),Math.round(ps*lf));
  const j=Math.min(cab[0],Math.round(cab[0]*Math.min(1,lf*(.7+h('j')*.5)))),w=Math.min(cab[1],Math.round(cab[1]*Math.min(1,lf*(.8+h('w')*.4)))),y=Math.max(0,b-j-w);
  const fr=Math.round({dom:62000,reg:178000,mid:305000,lh:695000}[cat]*(.8+fin*.35)*(.9+h('f')*.2)/100)*100,dir=Math.round(b*(.35+h('d')*.25));
  const b7=dd>=0?Math.min(b,Math.round(ps*fin*smpCurve(l,x+7))):b,ly=smpB(l,x,1),lyf=smpB(l,0,1);
  const r={b,j,w,y,g:Math.round(b*h('g')*.25),wl:lf>.97?Math.round(h('q')*9):0,tk:Math.round(b*(.45+(1-Math.min(1,x/60))*.5)),fr,rev:b*fr,anc:b*(cat==='dom'?6000:22000),dir,agt:b-dir,con:cat==='lh'?Math.round(b*h('c')*.15):0,tg:smpTg(l),ly,lyf,pu:b-b7,smp:1,snap:''};
  r.pc=Math.round(b*(.025+h('pc')*.05));r.pi=Math.round(b*(.006+h('pi')*.018));   // 소아(예약에 포함) · 유아(좌석 없음, 별도)
  if(dd<0){const ns=Math.round(b*(.015+h('ns')*.05)),gs=Math.round(b*h('gs')*.012),nc=r.pc&&b?Math.round(ns*r.pc/b):0;r.gsh=gs;r.fl=Math.max(0,b-ns+gs);r.fc=Math.max(0,r.pc-nc);r.fi=Math.max(0,r.pi-(h('ni')<.15?1:0));}
  if(dd<0)r.fl=Math.round(b*(.94+h('s')*.05));return r;
}
/* 예시 기준일 기록(매주 월요일): 실제 기록이 없는 편의 부킹 커브 · 예약 추이용 */
const _sh=new Map();
function sampleHist(l,yr){const k=l.id+'|'+(yr?1:0)+'|'+pseats(l)+'|'+tdayN();if(_sh.has(k))return _sh.get(k);if(_sh.size>60000)_sh.clear();
  const dep=dnum(l.date)-(yr?364:0),t0=tdayN(),end=Math.min(dep,t0),h={};let d=dep-126;d+= (8-isoDow(d))%7;
  for(;d<=end;d+=7)h[dstr(d)]={b:smpB(l,dep-d,yr),smp:1};if(end>=dep-126)h[dstr(end)]={b:smpB(l,dep-end,yr),smp:1};_sh.set(k,h);return h;}
const hasRec=h=>{if(!h)return false;for(const sn in h)if(h[sn].b!=null)return true;return false;};
function salesHist(l){if(SALEF)SALEF.need(l.date.slice(0,7));const h=DB.sales[l.id];if(hasRec(h))return h;return DB.ui.sample&&l.kind!=='F'&&l.kind!=='C'?sampleHist(l,0):null;}
function lyHist(l){if(SALEF)SALEF.need(dstr(dnum(l.date)-364).slice(0,7));const h=DB.sales[l.fn+'|'+dstr(dnum(l.date)-364)+'|'+l.from];if(hasRec(h))return h;return DB.ui.sample&&l.kind!=='F'&&l.kind!=='C'&&!hasRec(DB.sales[l.id])?sampleHist(l,1):null;}
/* 기준일 기록에서 「출발 x일 전」 시점의 예약 수 */
function bAt(h,date,x){if(!h)return null;const lim=dnum(date)-x;let v=null;for(const sn of Object.keys(h).sort()){if(dnum(sn)>lim)break;if(h[sn].b!=null)v=h[sn].b;}return v;}
function salesRec(l){
  if(l.kind==='F')return null;if(SALEF)SALEF.need(l.date.slice(0,7));
  let hst=DB.sales[l.id];if(hst){const ks=Object.keys(hst).sort(),lr=hst[ks[ks.length-1]];if(!SF.some(k=>lr[k]!=null))hst=null;}
  if(hst){const ks=Object.keys(hst).sort(),last=ks[ks.length-1],r=Object.assign({},hst[last],{snap:last,nsnap:ks.length});
    const lim=dstr(dnum(last)-7);let pk=null;for(const k of ks)if(k<=lim)pk=k;if(pk!=null&&hst[pk].b!=null&&r.b!=null)r.pu=r.b-hst[pk].b;
    if(r.ly==null){if(SALEF)SALEF.need(dstr(dnum(l.date)-364).slice(0,7));const o=DB.sales[l.fn+'|'+dstr(dnum(l.date)-364)+'|'+l.from];if(o){const ld=dstr(dnum(l.date)-364),v=bAt(o,ld,Math.max(0,dnum(l.date)-dnum(last)));if(v!=null){r.ly=v;r.lyf=bAt(o,ld,-1e5);}}}
    if(r.rev==null&&l.kind==='C'&&l.camt!=null)r.rev=l.camt;if(r.rev==null&&r.b!=null&&r.fr!=null)r.rev=r.b*r.fr;if(r.g==null){const gs=grpSum(l);if(gs.tot)r.g=gs.tot;}if(r.tg==null){const t=tgtOf(l);if(t!=null)r.tg=t;}return r;}
  if(l.kind==='C'){const b=l.cs!=null?l.cs:pseats(l);return {b,g:b,tk:l.cst==='Q'?0:b,rev:l.camt!=null?l.camt:null,cht:1,snap:''};}
  if(!DB.ui.sample)return null;const sr=sampleRec(l),gs=grpSum(l);if(gs.tot)sr.g=gs.tot;const t=tgtOf(l);if(t!=null)sr.tg=t;return sr;
}
/* 목표 페이스: 출발 전 편은 「최종 목표 × 작년 같은 편의 같은 시점 / 작년 최종」(작년 기록이 있을 때) */
function tgNow(r){if(!r||r.tg==null)return null;if(r.ly!=null&&r.lyf>0&&r.ly<r.lyf)return r.tg*r.ly/r.lyf;return r.tg;}
function mval(l,r,m){if(!r||r.b==null)return null;const s=seatsOf(l);
  if(m==='lf')return r.b/s*100;if(m==='tgt'){const t=tgNow(r);return t==null?null:r.b/s*100-t;}if(m==='yoy')return r.ly?(r.b/r.ly-1)*100:null;
  if(m==='pu')return r.pu==null?null:r.pu;if(m==='tkr')return r.tk==null||!r.b?null:r.tk/r.b*100;if(m==='grp')return r.g==null||!r.b?null:r.g/r.b*100;return null;}
const METRICS={lf:['예약률','%',[50,70,85]],tgt:['목표 대비','%p',[-15,-5,5]],yoy:['전년 대비','%',[-10,0,10]],pu:['7일 예약 증감','명',[0,5,15]],tkr:['발권률','%',[50,70,85]],grp:['단체 비중','%',[5,15,30]]};
function mcls(m,v,over){if(v==null)return 'svn';if(m==='lf'&&over)return 'sv4';const th=METRICS[m][2];return v<th[0]?'sv0':v<th[1]?'sv1':v<th[2]?'sv2':'sv3';}
const CSV_ALIAS={fn:['편명','flight','fn','flt'],date:['출발일','date','일자','날짜'],snap:['기준일','snapshot','asof'],b:['예약','예약수','booked','bkd','총예약'],j:['비즈니스','비즈니스예약','j','c','business'],w:['프리미엄','프리미엄이코노미','w','premium'],y:['이코노미','이코노미예약','y','economy'],g:['단체','단체예약','group','grp'],wl:['대기','대기자','waitlist','wl'],tk:['발권','발권수','ticketed','tkt'],fr:['평균운임','운임','fare','yield'],rev:['매출','여객매출','revenue','rev'],anc:['부가매출','부가','ancillary','anc'],dir:['직판','direct','웹'],agt:['간판','여행사','agent','대리점'],con:['환승','연결','connecting','transfer'],tg:['목표','목표lf','목표예약률','target'],ly:['전년','전년예약','전년실적','ly'],au:['판매가능석','au','판매좌석'],fl:['탑승','탑승실적','탑승인원','실적','flown','boarded'],pc:['소아','소아예약','child','chd'],pi:['유아','유아예약','infant','inf'],fc:['소아탑승','chd_flown'],fi:['유아탑승','inf_flown'],gsh:['고쇼','goshow','go-show','gosh']};
function applyCSV(text,snapDate,fromHint){
  const rows=text.split(/\r?\n/).map(r=>r.trim()).filter(Boolean);if(!rows.length)return {ok:0,bad:0};
  const split=r=>r.split(/[,\t;]/).map(x=>x.trim().replace(/^"|"$/g,''));
  let cols=['fn','date','b','fr'],start=0;const h=split(rows[0]).map(x=>x.toLowerCase().replace(/\s|\(.*?\)/g,''));
  if(!/^[a-z0-9]{2}\d{1,4}$/i.test(h[0])){cols=h.map(x=>{for(const k in CSV_ALIAS)if(CSV_ALIAS[k].indexOf(x)>=0)return k;return null;});start=1;}
  const fi=cols.indexOf('fn'),di=cols.indexOf('date');if(fi<0||di<0)return {ok:0,bad:rows.length,err:'편명·출발일 열을 찾지 못했습니다.'};
  const from={};allPats().forEach(p=>{(from[p.fn]=from[p.fn]||[]).indexOf(p.fr)<0&&from[p.fn].push(p.fr);});
  let ok=0,bad=0,deny=0;
  for(let i=start;i<rows.length;i++){const c=split(rows[i]);let fn=(c[fi]||'').toUpperCase().replace(/\s/g,'');if(/^\d+$/.test(fn))fn='TW'+fn;
    const m=/^(\d{4})[-./]?(\d{1,2})[-./]?(\d{1,2})$/.exec(c[di]||'');const fl=from[fn];
    if(!m||!fl){bad++;continue;}const date=m[1]+'-'+pad(+m[2])+'-'+pad(+m[3]);const rec={};
    cols.forEach((k,x)=>{if(k&&SF.indexOf(k)>=0&&c[x]!==undefined&&c[x]!==''){const v=Number(String(c[x]).replace(/[,%원₩]/g,''));if(Number.isFinite(v))rec[k]=v;}});
    if(!Object.keys(rec).length){bad++;continue;}
    const si=cols.indexOf('snap'),sm=si>=0&&/^(\d{4})[-./]?(\d{1,2})[-./]?(\d{1,2})$/.exec(c[si]||''),snap=sm?sm[1]+'-'+pad(+sm[2])+'-'+pad(+sm[3]):snapDate;
    rec.u=Date.now();rec.e=editId();if(DB.ui.me)rec.by=DB.ui.me;
    if(!canRev()||SALEF&&!SALEF.money()){delete rec.fr;delete rec.rev;delete rec.anc;}let hit=0;
    fl.forEach(fr=>{const pp=allPats().find(x=>x.fn===fn&&x.fr===fr);if(!canEdit(fr,pp?pp.to:'')||SALEF&&!SALEF.can()){return;}hit++;const key=fn+'|'+date+'|'+fr;const pv=(DB.sales[key]=DB.sales[key]||{})[snap],nr=DB.sales[key][snap]=Object.assign({},pv,rec,{u:editU(rec,pv)});delete nr.xv;histPut(pv,nr,Object.keys(rec).filter(f=>SF.indexOf(f)>=0));if(nr.x&&RVK&&pv&&RVS.has(pv)&&RVS.get(pv)!=='!')delete nr.x;else if(nr.x)rvPend(nr,Object.keys(rec));stouch(key,snap,!!DB.ui.me,pv);});if(hit)ok++;else deny++;}
  if(ok)DB.ui.sample=0;return {ok,bad,deny};
}
function setBooked(l,patch,snap){
  const h=DB.sales[l.id]=DB.sales[l.id]||{},ks=Object.keys(h).sort(),base=ks.length?h[ks[ks.length-1]]:{};
  const prev=h[snap],xs=prev&&prev.x!=null?prev:base,r=h[snap]=Object.assign({},base,prev,patch);for(const k in patch)if(patch[k]==null)delete r[k];
  histPut(prev,r,Object.keys(patch));if(r.x&&RVK&&RVS.has(xs)&&RVS.get(xs)!=='!')delete r.x;
  else if(r.x)rvPend(r,Object.keys(patch));   // 3.44.15(S53-03): 키 없이 수정한 매출 칸 — 나중에 암호문을 풀 때 이 칸은 새 입력(지운 것 포함)을 남김
  r.u=editU(prev,base);r.e=editId();delete r.xv;if(DB.ui.me)r.by=DB.ui.me;else delete r.by;   // 삭제한 칸도 기록으로 남겨 공유 때 삭제해진 것이 전달되게 함
  stouch(l.id,snap,!!DB.ui.me,prev||base);
}
/* 공유: 편·기준일별 기록마다 수정한 시각(u)을 두고, 더 나중 것을 남기는 방식으로 합침 */
/* 날짜별 운항 실적(opd)은 한 기록에 그날 편이 모두 들어 있어, 나중 저장분으로 통째 변경하면 다른 PC만 가진 편이 사라질 수 있음 → 편 단위로 합침.
   나중 기록이 앞 기록의 편을 다 가지고 있으면 그대로 받고, 아니면 합친 기록을 이 PC가 새로 저장한 것으로 둠(다른 PC도 이 기록을 받아 같아짐) */
function opdUnion(k,a,b){const bl=(b.u||0)>(a.u||0)||((b.u||0)===(a.u||0)&&JSON.stringify(b.v)>JSON.stringify(a.v)),late=bl?b:a,early=bl?a:b,v=Object.assign({},late.v);let add=false;
  for(const f in early.v)if(!(f in v)){v[f]=early.v[f];add=true;}
  if(!add){if(late===a)return false;DB.opd[k]=b;return true;}
  const r={v,u:Date.now()};if(DB.ui.me)r.by=DB.ui.me;DB.opd[k]=r;return true;}
/* 3.29.5(S5-04): 수동 「입력 내보내기」에도 팀 공유 폴더와 같은 기획 · 운송 · 경영 자료(PLN: 조직 org · 예산 bdg · 설정 stc 등)를 넣음 — 받는 쪽 mergeShare가 기록 단위로 합침 */
/* 3.33.0: 시장 분석 설정(DB.mkCfg — al 항공사 · rt 노선 공급석 추정, pubAdd 보류 월 추가) 팀 공유. 항목마다 u(저장 시각) · by(저장한 사람), 지움은 {del,u,by}. 공유 키 = 묶음|항목 */
const MKCS=['al','rt','pubAdd'];
function mkcRecs(by,C0){const C=C0||(DB&&DB.mkCfg)||{},o={};for(const s of MKCS)for(const k in C[s]||{}){const r=C[s][k];if(r&&typeof r==='object'&&(by==null||r.by===by))o[s+'|'+k]=r;}return o;}
/* 3.33.1(S21-01): 같은 저장 시각이면 저장한 사람 이름 → 내용 순으로 정해 어느 순서로 받아도 모든 기기가 같은 값으로 모임(옛 항목 u 0끼리도 같음 — u가 있는 항목은 u 0이 덮지 않음) */
function mkcCmp(x,y){const d=(x.u||0)-(y.u||0);if(d)return d;const bx=String(x.by||''),by=String(y.by||'');if(bx!==by)return bx<by?-1:1;let jx='',jy='';try{jx=JSON.stringify(x);jy=JSON.stringify(y);}catch(e){}return jx===jy?0:jx<jy?-1:1;}
/* 3.33.1(S21-02): 내 기기 저장 시각 = 지금과 (그 항목에 이미 있는 시각 + 1) 중 큰 값 — 기기 시계가 늦어도 받은 값 뒤의 수정 · 취소가 이김 */
/* 3.35.3(GPT 23차 S23-01): 키를 정렬한 내용 문자열 — 대장 쓰기 판단에 그대로 사용(해시 충돌 없음) */
function mkcStable(v){if(v===null||typeof v!=='object')return JSON.stringify(v);if(Array.isArray(v))return '['+v.map(mkcStable).join(',')+']';return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+mkcStable(v[k])).join(',')+'}';}
function mkcHash(k,r){let t='';try{t=k+'\u0001'+JSON.stringify(r);}catch(e){t=k;}let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))%2147483647;return h;}
function mkcU(prev){return Math.max(Date.now(),((prev&&+prev.u)||0)+1);}
function mkcMerge(KC){let n=0;if(!KC||typeof KC!=='object')return 0;for(const key in KC){const i=key.indexOf('|'),s=key.slice(0,i),k=key.slice(i+1),b=KC[key];if(i<1||MKCS.indexOf(s)<0||!k||!b||typeof b!=='object'||Array.isArray(b))continue;
    const C=DB.mkCfg||(DB.mkCfg={al:{},rt:{}}),S=C[s]||(C[s]={}),a=S[k];if(!a||mkcCmp(b,a)>0){S[k]=b;n++;}}return n;}
/* 3.197.0: 서버에서 함께 사용하는 영업 기록 종류는 공유 폴더 · 공유 파일로 보내지도 받지도 않음 */
let SRVRECF=null,SRVDENY=null;const srvRec=k=>!!SRVRECF&&SRVRECF(k);
/* 서버에서 함께 쓰는 기록인데 저장 권한이 없으면 알리고 그 동작을 멈춤 — 화면이 「저장했습니다」를 보이거나 입력한 내용을 지우지 않게 */
function srvNeed(k,id){if(SRVDENY&&SRVDENY(k,id))throw new Error('sd-denied');}
const MKCK={al:'mka',rt:'mkr',pubAdd:'mkp'};
function shareData(){plnInit();const o={type:'tw-barchart-share',ver:1,at:Date.now(),by:DB.ui.me||'',sales:srvRec('bkg')?{}:DB.sales,memo:srvRec('memo')?{}:DB.memo,grp:srvRec('grp')?{}:DB.grp,tgt:srvRec('tgt')?{}:DB.tgt,chx:srvRec('chx')?{}:DB.chx,mkc:mkcOut(mkcRecs())};for(const c of PLN)o[c]=srvRec(c)?{}:DB[c]||{};return o;}
function mkcOut(R){const o={};for(const k in R)if(!srvRec(MKCK[k.slice(0,k.indexOf('|'))]))o[k]=R[k];return o;}
const grpTie=(b,a)=>{const x=JSON.stringify(b),y=JSON.stringify(a);return x!==y&&x>y;};
/* 3.44.16(S54-02) → 3.44.17(S55-01): 키를 기다린 기록을 다시 잠근 것은 입력 시각(u)이 아니라 다시 잠금 순번(xv)으로 표시.
   기록 선택: 입력 시각이 늦은 쪽 → 같으면 다시 잠금 순번이 큰 쪽(같은 입력의 최종 암호문). 오래된 대기본을 늦게 다시 잠가도 더 새 입력을 이기지 않음 */
/* 3.44.18(S56-01): 사용자 입력마다 편집 번호(e)를 붙이고, 입력 시각(u)은 그 기록의 이전 시각보다 늘 크게(editU) — 보고 수정한 입력은 언제나 더 늦은 시각.
   같은 시각이면: 같은 편집(e 같음)끼리만 다시 잠금 순번(xv)으로 최종본을 선택하고, 서로 다른 편집이면 편집 번호로 정해 모든 창 · 팀이 같은 쪽을 고름 */
const editId=()=>{try{const a=new Uint32Array(2);crypto.getRandomValues(a);return a[0].toString(36)+a[1].toString(36);}catch(e){return Math.random().toString(36).slice(2);}};
const editU=(...o)=>Math.max(Date.now(),...o.map(x=>x&&x.u?x.u+1:0));
/* 3.44.19(S57-01): 비교에 진 사본의 암호문으로 빈 칸을 채우는 것은 같은 편집(u · e 같음)의 실제 누락일 때만 — 키를 기다리는 표시(xp)가 있는 대기본이나 다른 편집이면 채우지 않음(이미 지운 값이 복원되지 않게) */
/* 3.44.20(S58-01): 채웠으면 변경 수(n)에 넣어, 키 없는 창의 팀 공유 동기화에서도 저장(afterMerge → saveNow)되게 함 */
const xFill=(b,a,F)=>!!b.x&&!a.x&&!b.xp&&(b.u||0)===(a.u||0)&&(b.e||'')===(a.e||'')&&(b.xv||0)>=(a.xv||0)&&!rvPlain(a,F);
const recNewer=(b,a)=>{const bu=b.u||0,au=a.u||0;if(bu!==au)return bu>au;if((b.e||'')===(a.e||''))return (b.xv||0)>(a.xv||0);return String(b.e||'')>String(a.e||'');};
function mergeShare(inc,own){let n=0;if(!own){inc=Object.assign({},inc);for(const k of ['memo','grp','tgt','chx',...PLN])if(srvRec(k))delete inc[k];if(inc.mkc)inc.mkc=mkcOut(inc.mkc);if(srvRec('bkg'))delete inc.sales;}   /* own = 이 기기의 다른 창이 저장한 자료 */const S=inc.sales||{},M=inc.memo||{};
  for(const k in S){const h=DB.sales[k]=DB.sales[k]||{};for(const sn in S[k]){const a=h[sn],b=S[k][sn];if(!a&&SALEF&&!SALEF.fresh(k,b))continue;if(!a||recNewer(b,a)){if(a&&(b.u||0)>(a.u||0))ovwNote(k,sn,a,b);h[sn]=b;n++;stouch(k,sn,!!DB.ui.me&&b.by===DB.ui.me,a);}else if(xFill(b,a,RVF.sales)){a.x=b.x;stouch(k,sn,false);n++;}}}
  for(const k in M){const a=DB.memo[k],b=M[k];if(!a||(b.u||0)>(a.u||0)){DB.memo[k]=b;n++;}}
  const G=inc.grp||{};for(const k in G){const a=DB.grp[k],b=G[k];if(b&&b.u>GRPCLK)GRPCLK=b.u;if(!a||(b.u||0)>(a.u||0)||((b.u||0)===(a.u||0)&&grpTie(b,a))){DB.grp[k]=b;n++;}}   // 저장 시각이 같으면 내용으로 정해 양쪽이 같은 기록을 고름(3.26.4)
  const T=inc.tgt||{};for(const k in T){const a=DB.tgt[k],b=T[k];if(!a||recNewer(b,a)){DB.tgt[k]=b;n++;}else if(xFill(b,a,RVF.tgt)){a.x=b.x;n++;}}
  const X=inc.chx||{};for(const k in X){const a=DB.chx[k],b=X[k];if(!a||recNewer(b,a)){DB.chx[k]=b;n++;for(const c in b.stn||{})if(!DB.stn[c]&&b.stn[c])DB.stn[c]=b.stn[c];}else if(xFill(b,a,RVF.chx)){a.x=b.x;n++;}}
  plnInit();for(const c of PLN){const I=inc[c]||{};for(const k in I){const a=DB[c][k],b=I[k];if(c==='opd'&&a&&b&&a.v&&b.v&&!a.del&&!b.del){if(opdUnion(k,a,b))n++;continue;}if(!a||(b.u||0)>(a.u||0)){DB[c][k]=b;n++;}}}n+=mkcMerge(inc.mkc);grpTouch();if(Object.keys(G).length)grpFix();dbBump();return n;}
function localNewer(file){const S=file.sales||{},M=file.memo||{};
  if(!srvRec('bkg'))for(const k in DB.sales)for(const sn in DB.sales[k]){const b=S[k]&&S[k][sn];if(!b||recNewer(DB.sales[k][sn],b))return true;}
  if(!srvRec('memo'))for(const k in DB.memo){const b=M[k];if(!b||(DB.memo[k].u||0)>(b.u||0))return true;}
  const G=file.grp||{};if(!srvRec('grp'))for(const k in DB.grp){const b=G[k];if(!b||(DB.grp[k].u||0)>(b.u||0))return true;}return false;}
/* ═════════ 블록 · 인센티브 관리대장 ═════════
   대장 한 줄 = 편명 + 기간 + 요일 + 좌석. 해당하는 모든 날짜 편에 자동 적용되고, 날짜별로 좌석·명단 상태만 따로 수정할 수 있음(ov) */
const GTY={B:'블록',I:'인센티브',G:'단체'};
/* 자료 버전: 기록이 바뀔 때마다 올림 → 예측 참조 등 캐시 키에 사용(빌드 3.26.3) */
let DBV=0;const dbBump=()=>{DBV++;};const dbVer=()=>DBV;
let _gi=null;
function grpTouch(){_gi=null;}
function grpIndex(){if(_gi)return _gi;_gi={};for(const id in DB.grp){const g=DB.grp[id];if(g.del)continue;const k=g.fn+'|'+g.fr;(_gi[k]=_gi[k]||[]).push(g);}return _gi;}
function grpFor(l){const a=grpIndex()[l.fn+'|'+l.from];if(!a)return [];const out=[],dw=String(isoDow(dnum(l.date)));
  for(const g of a){if(l.date<g.f||l.date>g.t||g.dow.indexOf(dw)<0||g.st==='cxl'||g.st==='inq')continue;/* 문의 · 취소 단계는 좌석을 잡지 않음(빌드 3.19.0) */const o=(g.ov&&g.ov[l.date])||{};if(o.x)continue;out.push({g,s:o.s!=null?o.s:g.s,ok:o.ok!=null?o.ok:g.ok});}return out;}
function grpSum(l){let tot=0,nn=0,n=0;const nm=[];for(const x of grpFor(l)){tot+=x.s;n++;if(!x.ok){nn+=x.s;nm.push(x.g.nm||GTY[x.g.ty]);}}return {tot,nn,n,nm};}
/* 단체 기록 저장 시각: 이 PC가 본 가장 늦은 시각보다 항상 뒤(같은 1/1000초에 받은 수정과 겹쳐 삭제 · 복원이 지는 일 방지, 3.29.0) */
let GRPCLK=0;
function grpSave(g){g.u=Math.max(Date.now(),GRPCLK+1);GRPCLK=g.u;if(DB.ui.me)g.by=DB.ui.me;DB.grp[g.id]=g;grpTouch();}
function grpNew(o){return Object.assign({id:'G'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),ty:'B',nm:'',fn:'',fr:'',to:'',f:'',t:'',dow:'1234567',s:0,ok:0,tl:null,memo:'',ov:{}},o);}
/* 왕복 단체(빌드 3.26.3): 가는 편(부모, rt) ↔ 오는 편(자식, pid). 좌석 · 명단 · 날짜 제외 · 삭제는 어느 경로에서 변경해도 짝에 같이 반영.
   짝의 같은 날 = 가는 편 날짜 + 체류일(오는 편 시작 − 가는 편 시작) */
function grpMate(g){if(!g)return null;const m=g.pid?DB.grp[g.pid]:g.rt?DB.grp[g.rt]:null;if(!m||m.id===g.id)return null;return (g.pid?m.rt===g.id:m.pid===g.id)?m:null;}
function grpStay(g,m){const p=g.pid?m:g,c=g.pid?g:m;return p.r?dnum(p.r)-dnum(p.f):dnum(c.f)-dnum(p.f);}
const grpMateDate=(g,m,date)=>dstr(dnum(date)+(g.pid?-1:1)*grpStay(g,m));
const GRP_SH=['s','ok','x'];
function grpSetDate(g,date,patch,all,solo){if(all||g.f===g.t){const P=Object.assign({},patch);delete P.x;Object.assign(g,P);if(all)for(const d in (g.ov||{}))for(const k in patch)delete g.ov[d][k];}else{g.ov=g.ov||{};g.ov[date]=Object.assign({},g.ov[date],patch);}grpSave(g);
  const m=!solo&&grpMate(g);if(m&&!m.del){const P={};for(const k of GRP_SH)if(k in patch)P[k]=patch[k];if(Object.keys(P).length)grpSetDate(m,grpMateDate(g,m,date),P,all,true);}}
// 한 날짜 빼기: 하루짜리면 삭제(왕복이면 짝도), 기간이면 그날만 제외(짝은 체류일만큼 옮긴 날)
function grpDropDate(g,date){if(g.f===g.t){grpDel(g);return 'del';}grpSetDate(g,date,{x:1},false);return 'x';}
// 삭제: 왕복이면 가는 편 · 오는 편을 함께(휴지통 복원도 함께)
function grpDel(g){const root=g.pid&&DB.grp[g.pid]?DB.grp[g.pid]:g;root.del=1;grpSave(root);const m=grpMate(root)||(g!==root?g:null);if(m&&!m.del){m.del=1;grpSave(m);}}
// 오는 편 기록 만들기 · 맞추기(가는 편 기준). 짝 날짜별 좌석 · 명단 · 제외(ov)도 체류일만큼 옮겨 맞춤
const grpDowShift=(dow,n)=>[...new Set([...(dow||'1234567')].map(d=>((+d-1+n)%7+7)%7+1))].sort().join('');
// 오는 편 id는 가는 편 id에서 정해짐(가는편id + 'R'): 두 PC가 각자 만들어도 같은 기록이 되어 병합이 수렴(빌드 3.26.4)
const grpRtId=g=>g.id+'R';
function grpRt(g){const k=g.rt&&DB.grp[g.rt];if(!g.rfn||!g.r){if(k&&!k.del){k.del=1;grpSave(k);}return null;}
  const stay=dnum(g.r)-dnum(g.f),tl=g.tl!=null&&g.tl!==''?+g.tl+stay:null,ov={};
  for(const d in (g.ov||{})){const o={};for(const q of GRP_SH)if(g.ov[d][q]!=null)o[q]=g.ov[d][q];if(Object.keys(o).length)ov[dstr(dnum(d)+stay)]=o;}
  const base={ty:g.ty,nm:g.nm,ag:g.ag,pic:g.pic,fn:g.rfn,fr:g.rfr,to:g.rto,f:g.r,t:dstr(dnum(g.t)+stay),dow:g.f===g.t?'1234567':grpDowShift(g.dow,stay),s:g.s,st:g.st,ok:g.ok,tl,memo:g.memo,pid:g.id,leg:'R',ov};
  const id=k&&k.pid===g.id?k.id:grpRtId(g),old=DB.grp[id];
  const c=old?Object.assign(old,base):grpNew(Object.assign({id},base));delete c.del;grpSave(c);
  if(g.rt!==c.id){g.rt=c.id;grpSave(g);}   // 부모의 짝 변경도 공유되는 변경으로 저장
  return c;}
// 오는 편을 직접 수정한 경우: 좌석 · 명단 · 편 · 출발일을 가는 편에 올리고 다시 맞춤
function grpRtUp(c){const p=c&&c.pid&&DB.grp[c.pid];if(!p||p.del)return null;p.s=c.s;p.ok=c.ok;p.rfn=c.fn;p.rfr=c.fr;p.rto=c.to;p.r=c.f;if(c.memo!=null)p.memo=c.memo;grpSave(p);grpRt(p);return p;}
// 병합 · 복원 뒤 짝 점검(3.26.4): ① 짝을 잃은 오는 편은 삭제 ② 오는 편이 없어진 가는 편은 오는 편을 다시 만듦(id 고정)
// ③ 짝이 맞는데 좌석 · 명단 · 단계가 다르면 나중에 저장된 쪽 값으로 맞춤. 같은 자료를 다시 병합하면 아무것도 바뀌지 않음
function grpFix(){let n=0;for(const id in DB.grp){const g=DB.grp[id];if(!g.pid||g.del)continue;const p=DB.grp[g.pid];if(!p||p.del||p.rt!==g.id){g.del=1;grpSave(g);n++;}}
  for(const id in DB.grp){const g=DB.grp[id];if(g.del||g.pid||!g.rfn||!g.r)continue;const k=g.rt&&DB.grp[g.rt];if(!k||k.del||k.pid!==g.id){grpRt(g);n++;}}
  for(const id in DB.grp){const p=DB.grp[id];if(p.del||p.pid||!p.rt)continue;const c=DB.grp[p.rt];if(!c||c.del||c.pid!==p.id)continue;
    if(+p.s===+c.s&&+(p.ok||0)===+(c.ok||0)&&(p.st||'')===(c.st||''))continue;const w=(c.u||0)>(p.u||0)?c:p,l=w===p?c:p;l.s=w.s;l.ok=w.ok;if(w.st!=null)l.st=w.st;grpSave(l);n++;}
  return n;}
function fnOperates(fn,fr,d){const ds=dstr(d),dw=String(isoDow(d));for(const p of allPats()){if(p.fn!==fn||p.fr!==fr||p.dow.indexOf(dw)<0)continue;const s=p.sn==='*'?{from:'0000',to:'9999'}:DB.seasons.find(x=>x.id===p.sn);if(!s||ds<s.from||ds>s.to||(p.ef&&ds<p.ef)||(p.et&&ds>p.et))continue;return true;}return false;}
function grpStat(g){let n=0,nn=0;const a=dnum(g.f),b=Math.min(dnum(g.t),a+800);for(let d=a;d<=b;d++){if(g.dow.indexOf(String(isoDow(d)))<0||!fnOperates(g.fn,g.fr,d))continue;const o=(g.ov&&g.ov[dstr(d)])||{};if(o.x)continue;n++;if(!(o.ok!=null?o.ok:g.ok))nn++;}return {n,nn};}
function enteredRec(l){const h=DB.sales[l.id];if(!h)return null;const ks=Object.keys(h).sort();return h[ks[ks.length-1]];}
/* IATA 시즌: 하계 = 3월 마지막 일요일 ~ 10월 마지막 일요일 전날, 동계 = 그 뒤 ~ 이듬해 3월 마지막 일요일 전날 */
function seasonDates(id){const m=/^([SW])(\d\d)$/.exec(id);if(!m)return null;const y=2000+ +m[2],ls=(yy,mm)=>{let d=dnum(yy+'-'+pad(mm)+'-31');while(isoDow(d)!==7)d--;return d;};
  return m[1]==='S'?{from:dstr(ls(y,3)),to:dstr(ls(y,10)-1),name:y+' 하계'}:{from:dstr(ls(y,10)),to:dstr(ls(y+1,3)-1),name:y+'/'+String(y+1).slice(2)+' 동계'};}
function nextSeasonId(){const s=DB.seasons.slice().sort((a,b)=>a.to<b.to?-1:1).pop(),m=s&&/^([SW])(\d\d)$/.exec(s.id);if(!m)return '';return m[1]==='S'?'W'+m[2]:'S'+pad(+m[2]+1);}
/* ═════════ 점검 ═════════ */
function validate(legs,a,b){
  const C=DB.cfg,issues=[],flag={};
  const mark=(sev,ls,msg,tid)=>{if(!ls.some(l=>l.arr>a&&l.dep<b))return;issues.push({sev,ids:ls.map(l=>l.id),msg,tail:tid});ls.forEach(l=>{if(sev==='e'||!flag[l.id])flag[l.id]=sev;});};
  const by={};legs.forEach(l=>{if(l.tail&&l.tail!=='TRAY'&&!l.cnl)(by[l.tail]=by[l.tail]||[]).push(l);});
  for(const t of DB.tails){const ls=by[t.id];if(!ls)continue;const wide=isWide(t.type),day={};let cum=null,mxHit=false;
    if(C.mx.on&&t.chk&&t.chk.asOf)cum=(+t.chk.fh||0)+C.mx.avg*Math.max(0,dnum(ls[0].date)-dnum(t.chk.asOf));
    for(let i=0;i<ls.length;i++){const l=ls[i],T=t.id+' '+tg(l);
      const rm=C.range.on?rngMsg(t,l,C.range):null;
      if(rm)mark('e',[l],`${T} ${l.from}–${l.to}: ${rm}`,t.id);
      else if(C.type.on&&!typeMatch(t,l.ty))mark('w',[l],`${T}: 기종 변경 ${PTY[l.ty]} → ${TYPES[t.type].name} (${PSEAT[l.ty]}석 → ${t.seats}석)`,t.id);
      const r=(C.seat.on||C.cabin.on)?salesRec(l):null,ps=pseats(l),moved=l.tail0&&l.tail!==l.tail0;
      if(C.seat.on){if(r&&r.b!=null&&r.b>t.seats){const ov=r.b-t.seats;if(t.seats<ps)mark('e',[l],`${T}: 기재 변경으로 좌석 부족 ${ov}명 (예약 ${r.b} / ${t.seats}석)`,t.id);else mark('w',[l],`${T}: 초과예약 ${ov}명 (예약 ${r.b} / ${t.seats}석)`,t.id);}
        else if(!r&&t.seats<ps)mark('w',[l],`${T}: 좌석 ${ps-t.seats}석 감소 (${ps} → ${t.seats}석)`,t.id);}
      if(C.cabin.on&&r){if(r.j!=null&&r.j>t.cab[0])mark(moved?'e':'w',[l],`${T}: 비즈니스 ${r.j-t.cab[0]}석 초과 (예약 ${r.j} / ${t.cab[0]}석)`,t.id);if(r.w!=null&&r.w>t.cab[1])mark(moved?'e':'w',[l],`${T}: 프리미엄 이코노미 ${r.w-t.cab[1]}석 초과 (예약 ${r.w} / ${t.cab[1]}석)`,t.id);}
      if(C.curfew.on){if(inCurfew(l.from,l.dep))mark('e',[l],`${T}: ${l.from} 커퓨 시간 출발 (${hm(l.dep,sOff(l.from,l.dep))} LT)`,t.id);if(inCurfew(l.to,l.arr))mark('e',[l],`${T}: ${l.to} 커퓨 시간 도착 (${hm(l.arr,sOff(l.to,l.arr))} LT)`,t.id);}
      if(C.block.on){const bk=blockHit(t.id,l);if(bk)mark('e',[l],`${T}: ${bk.kind==='AOG'?'AOG':'정비'} 블록(${bk.label})과 겹침`,t.id);}
      if(C.avail.on&&!tailAvail(t,l))mark('e',[l],`${T}: 기재 운용 기간(${t.in||''}~${t.out||''}) 밖`,t.id);
      if(C.util.on){const z=stz(t.base)||'Asia/Seoul';let s=l.dep;while(s<l.arr){const o=zoneOff(z,s),dn=Math.floor((s+o)/1440),seg=Math.min(l.arr,(dn+1)*1440-o)-s;const d=day[dn]=day[dn]||{m:0,last:l};d.m+=seg;d.last=l;s+=seg;}}
      if(cum!=null&&!mxHit){for(const bk of DB.blocks)if(bk.tail===t.id&&bk.kind==='MX'&&bk.e<=l.dep&&!bk._u&&bk.s>=dnum(t.chk.asOf)*1440){cum=0;bk._u=1;}
        cum+=blk(l)/60;const lim=wide?C.mx.wb:C.mx.nb;if(cum>lim){mark('w',[l],`${T}: 정비 점검 한도 초과 예상 (누적 ${Math.round(cum)} FH / 한도 ${lim} FH)`,t.id);mxHit=true;}}
      if(i){const p=ls[i-1],g=l.dep-p.arr;
        if(g<0){if(C.overlap.on)mark('e',[p,l],`${t.id} ${tg(p)} · ${tg(l)}: 시간 겹침 ${dur(-g)}`,t.id);}
        else if(C.turn.on){const mt=minTurn(p,l,t);if(g<mt)mark('w',[l],`${t.id} ${tg(p)} → ${tg(l)}: ${p.to} 지상시간 ${g}분 (최소 ${mt}분)`,t.id);}
        if(C.cont.on&&p.to!==l.from)mark('e',[p,l],`${t.id} ${tg(p)} → ${tg(l)}: 지점 불연속 (${p.to} 도착 → ${l.from} 출발)`,t.id);
        if(C.fdp.on&&p.from===l.to&&p.to===l.from&&g>=0&&g<180&&(p.arr0-p.dep0)+(l.arr0-l.dep0)<=C.fdp.mb){const f=l.arr-p.dep+C.fdp.rep;if(f>C.fdp.max)mark('w',[l],`${t.id} ${tg(p)} · ${tg(l)}: 왕복 근무시간 ${dur(f)} (한도 ${dur(C.fdp.max)}, 간이 계산)`,t.id);}}
    }
    if(C.util.on)for(const d in day)if(day[d].m>C.util.max*60)mark('w',[day[d].last],`${t.id} ${dstr(+d).slice(5)}: 일 가동시간 ${(day[d].m/60).toFixed(1)}h (한도 ${C.util.max}h)`,t.id);
  }
  DB.blocks.forEach(bk=>delete bk._u);
  if(C.nn.on){const td=Math.floor((Date.now()/60000+540)/1440);for(const l of legs){if(l.cnl)continue;const d=dnum(l.date)-td;if(d<0)continue;let s=0;const nm=[];for(const x of grpFor(l)){if(x.ok)continue;if(d<=(x.g.tl!=null&&x.g.tl!==''?+x.g.tl:C.nn.days)){s+=x.s;nm.push(x.g.nm||GTY[x.g.ty]);}}
    if(s)mark('w',[l],`${tg(l)} ${l.from}–${l.to}: 노네임 ${s}석 · 출발 ${d}일 전 (${nm.join(', ')})`,l.tail||'');}}
  if(C.unas.on){const u=legs.filter(l=>(!l.tail||l.tail==='TRAY')&&!l.cnl&&l.arr>a&&l.dep<b);if(u.length)issues.push({sev:'w',ids:u.map(l=>l.id),msg:`미배정 ${u.length}편 — 맨 아래 「미배정」 줄에 있습니다`,tail:'TRAY'});}
  return {issues,flag};
}
/* ═════════ 끌기 · 지연 전파 · 교환 ═════════ */
function legsOfTail(legs,tid){return legs.filter(l=>l.tail===tid&&!l.cnl).sort((a,b)=>a.dep-b.dep);}
function propagate(legs,tid,dirty){
  if(!DB.ui.autoProp)return;const t=tailById(tid);if(!t)return;
  for(let pass=0;pass<60;pass++){const ls=legsOfTail(legs,tid);let ch=false;
    for(let i=1;i<ls.length;i++){const p=ls[i-1],x=ls[i];if(!dirty.has(p.id))continue;const need=p.arr+minTurn(p,x,t);
      if(x.dep<need){const d=Math.ceil((need-x.dep)/5)*5;x.dep+=d;x.arr+=d;setI(x.id,{dt:x.dep-x.dep0});dirty.add(x.id);ch=true;}}
    if(!ch)break;}
}
function groupOf(legs,id,mode){
  const l=legs.find(x=>x.id===id);if(!l)return [];if(mode==='leg'||!l.tail||l.tail==='TRAY')return [l];
  const ls=legs.filter(x=>x.tail===l.tail).sort((a,b)=>a.dep-b.dep),i=ls.indexOf(l);
  if(mode==='after')return ls.slice(i);
  const t=tailById(l.tail),rev=(a,b)=>a&&b&&a.to===b.from&&a.from===b.to;
  const out=l.from===(t&&t.base)||(isKR(l.from)&&!isKR(l.to));
  if(out&&rev(l,ls[i+1]))return [l,ls[i+1]];if(!out&&rev(ls[i-1],l))return [ls[i-1],l];if(rev(l,ls[i+1]))return [l,ls[i+1]];return [l];
}
function moveLegs(legs,ids,dt,target){
  const ls=ids.map(i=>legs.find(l=>l.id===i)).filter(Boolean);if(!ls.length)return;const origin=ls[0].tail;
  ls.forEach(l=>{l.dep+=dt;l.arr+=dt;const p={dt:l.dep-l.dep0};if(target){l.tail=target;p.t=target;}setI(l.id,p);});
  if((!target||target===origin)&&dt>0&&origin&&origin!=='TRAY')propagate(legs,origin,new Set(ids));
}
function swapFrom(legs,id,target){const l=legs.find(x=>x.id===id);if(!l||!l.tail||l.tail===target)return;const a=l.tail,t=l.dep;
  const A=legs.filter(x=>x.tail===a&&x.dep>=t),B=legs.filter(x=>x.tail===target&&x.dep>=t);A.forEach(x=>setI(x.id,{t:target}));B.forEach(x=>setI(x.id,{t:a}));}
/* ═════════ 저장 단위 ═════════
   이 컴퓨터: 예약 기록을 출발 월별로 나눠 저장(바뀐 달만) · 공유 폴더: 출발 월 × 기준 월 파일 */
const SDM=new Set(),HDM=new Set();let SALL=false,HALL=false;
const smon=k=>k.split('|')[1].slice(0,7);
/* 3.198.0: 예약 기록을 서버에서 함께 사용할 때 화면 쪽에 알리는 연결점 — ed(편, 기준일, 수정하기 전 값) · need(출발 월) · can(편집) · money(금액 편집) */
let SALEF=null;
function stouch(k,sn,mine,prev){if(SALEF)SALEF.ed(k,sn,prev);SDM.add(smon(k));if(mine&&sn)HDM.add(smon(k)+'|'+sn.slice(0,7));}
function salesFlag(all){if(all){SALL=true;HALL=true;}return {SDM,HDM,get SALL(){return SALL;},set SALL(v){SALL=v;},get HALL(){return HALL;},set HALL(v){HALL=v;}};}
/* 기준일 기록 솎아 내기: 최근 14일은 날마다, 15~180일은 주마다(그 주 마지막), 그 전은 달마다(그 달 마지막) 하나만 남김.
   기준일 기록은 이전 값을 이어받아 저장되므로 묶음의 마지막 기록에 그때까지의 값이 모두 들어 있음 */
function thinSales(todayStr){const t=dnum(todayStr);let removed=0,kept=0;
  for(const k in DB.sales){const h=DB.sales[k],sn=Object.keys(h);if(sn.length<2){kept+=sn.length;continue;}sn.sort();const last={};
    for(const d of sn){const n=dnum(d),age=t-n;const bk=age<=14?'d'+d:age<=180?'w'+(n-(isoDow(n)-1)):'m'+d.slice(0,7);last[bk]=d;}
    const keep=new Set(Object.values(last));for(const d of sn){if(keep.has(d)){kept++;continue;}const r=h[d];delete h[d];removed++;stouch(k,d,!!DB.ui.me&&r.by===DB.ui.me);}}
  return {removed,kept};}
function salesCount(){let n=0,f=0;for(const k in DB.sales){f++;n+=Object.keys(DB.sales[k]).length;}return {n,f};}
/* ═════════ 휴지통 ═════════ 바로 삭제되던 것(스케줄 행 · 시즌 · 기재 · 정비 블록 · 취항지 · 마이 바차트)은 여기 보관.
   공유되는 것(블록 대장 · 부정기 · 사용자)은 원래 삭제한 표시로 남으므로 그 표시를 되돌림 */
function toTrash(kind,label,data){DB.trash=DB.trash||[];DB.trash.unshift({id:'T'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),kind,label,at:Date.now(),by:DB.ui.me||'',data:JSON.parse(JSON.stringify(data))});if(DB.trash.length>400)DB.trash.length=400;}
function purgeTrash(days){const lim=Date.now()-(days||90)*864e5;const n0=(DB.trash||[]).length;DB.trash=(DB.trash||[]).filter(x=>x.at>lim);return n0-DB.trash.length;}
function trashList(){const o=(DB.trash||[]).map(x=>({src:'t',id:x.id,kind:x.kind,label:x.label,at:x.at,by:x.by}));const lim=Date.now()-90*864e5;
  for(const k in DB.grp){const g=DB.grp[k];if(g.del&&!g.pid&&(g.u||0)>lim)o.push({src:'grp',id:k,kind:'grp',label:`${GTY[g.ty]} 「${g.nm}」 ${g.fn} ${g.fr}–${g.to||''}`,at:g.u,by:g.by||''});}
  for(const k in DB.chx){const x=DB.chx[k];if(x.del&&(x.u||0)>lim)o.push({src:'chx',id:k,kind:'chx',label:`${KIND[x.kind]} ${x.fn} ${x.fr}–${x.to} (${x.ef===x.et?x.ef:x.ef+' ~ '+x.et})`,at:x.u,by:x.by||''});}
  const U=(DB.adm||{}).users||{};for(const k in U){const x=U[k];if(x.del&&(x.u||0)>lim)o.push({src:'usr',id:k,kind:'usr',label:`사용자 「${x.nm}」`,at:x.u,by:''});}
  return o.sort((a,b)=>b.at-a.at);}
function restoreTrash(src,id){
  if(src==='grp'){const g=DB.grp[id];if(!g)return '찾을 수 없습니다.';delete g.del;grpSave(g);const k=g.rt&&DB.grp[g.rt];if(k&&k.del&&k.pid===g.id){delete k.del;grpSave(k);}else if(g.rfn&&g.r&&(!k||k.pid!==g.id))grpRt(g);return null;}
  if(src==='chx'){const x=DB.chx[id];if(!x)return '찾을 수 없습니다.';delete x.del;if(chxClash(x)){x.del=1;return `같은 날 같은 편명(${x.fn})이 이미 있어 복원하지 못했습니다.`;}chxSave(x);return null;}
  if(src==='usr'){const x=DB.adm.users[id];if(!x)return '찾을 수 없습니다.';if(Object.values(DB.adm.users).some(y=>!y.del&&y.id!==x.id&&y.nm===x.nm))return '같은 이름의 사용자가 이미 있습니다.';delete x.del;x.u=Date.now();return null;}
  const i=(DB.trash||[]).findIndex(x=>x.id===id);if(i<0)return '찾을 수 없습니다.';const T=DB.trash[i],d=T.data;
  if(T.kind==='pat'){if(!DB.seasons.some(s=>s.id===d.sn))return `${d.sn} 시즌이 없어 복원하지 못했습니다. 시즌을 먼저 만들어 주세요.`;if(DB.pats.some(p=>p.id===d.id))d.id='P'+(seqNext());DB.pats.push(d);}
  else if(T.kind==='season'){if(DB.seasons.some(s=>s.id===d.s.id))return `${d.s.id} 시즌이 이미 있습니다.`;if(DB.seasons.some(s=>d.s.from<=s.to&&d.s.to>=s.from))return '다른 시즌과 날짜가 겹쳐 복원하지 못했습니다.';DB.seasons.push(d.s);DB.seasons.sort((a,b)=>a.from<b.from?-1:1);d.pats.forEach(p=>{if(DB.pats.some(q=>q.id===p.id))p.id='P'+(seqNext());DB.pats.push(p);});}
  else if(T.kind==='tail'){if(DB.tails.some(t=>t.id===d.t.id))return `${d.t.id} 기재가 이미 있습니다.`;DB.tails.push(d.t);(d.blocks||[]).forEach(b=>DB.blocks.push(b));}
  else if(T.kind==='stn'){if(DB.stn[d.code])return `${d.code} 공항이 이미 있습니다.`;DB.stn[d.code]=d.v;}
  else if(T.kind==='view'){let nm=d.name;while(DB.views.some(v=>v.name===nm))nm+=' (복구)';d.name=nm;DB.views.push(d);}
  else if(T.kind==='sched'){if(!DB.seasons.some(x=>x.id===d.sn))return `${d.sn} 시즌이 없어 복원하지 못했습니다.`;const now=DB.pats.filter(p=>p.sn===d.sn);toTrash('sched',`${d.sn} 시즌 스케줄 — 복원 전 ${now.length}줄`,{sn:d.sn,pats:now});DB.pats=DB.pats.filter(p=>p.sn!==d.sn).concat(d.pats);DB.trash.splice(DB.trash.findIndex(x=>x.id===id),1);return null;}
  else if(T.kind==='blk'){if(!DB.tails.some(t=>t.id===d.tail))return `${d.tail} 기재가 없어 복원하지 못했습니다.`;DB.blocks.push(d);}
  DB.trash.splice(i,1);return null;}
/* ═════════ 부정기 · 전세 · 페리 ═════════
   시즌 스케줄과 따로 두는 날짜 지정 편. 기록마다 수정한 시각이 있어 예약 자료처럼 팀 공유 폴더로 합쳐짐(팀 기준 스케줄을 받아도 삭제되지 않음) */
const KIND={S:'정기',X:'부정기',C:'전세',F:'페리'},KSHORT={X:'부정기',C:'전세',F:'페리'};
/* 페리 목적(사장님 12/18 — 항공기와 운항승무원만 이동하는 편). 승무원 자동 편성은 페리 구간에 운항승무원만(객실은 fcc=1일 때만) */
const FERP={gen:'일반 페리',rep:'기재 이동(운용)',sub:'대체편 투입',mxi:'정비 입고',mxo:'정비 출고',tst:'시험 비행'};
const kindNm=x=>KIND[x.kind]+(x.kind==='F'&&FERP[x.fp]?' · '+FERP[x.fp]:'');
function chxList(){const o=[];for(const k in DB.chx||{}){const x=DB.chx[k];if(!x.del)o.push(x);}return o;}
function allPats(){const c=chxList();return c.length?DB.pats.concat(c):DB.pats;}
function chxNew(o){return Object.assign({id:'X'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),sn:'*',kind:'C',fn:'',fr:'',to:'',dep:600,arr:720,dow:'1234567',ty:'NB',ef:'',et:'',src:'U',cn:'',cs:null,camt:null,cst:'F',memo:''},o);}
function chxSave(x){x.u=editU(DB.chx[x.id],x);x.e=editId();delete x.xv;if(DB.ui.me)x.by=DB.ui.me;x.stn={};[x.fr,x.to].forEach(c=>{if(DB.stn[c])x.stn[c]=DB.stn[c];});DB.chx[x.id]=x;grpTouch();}
function chxDates(x){const o=[];if(!x.ef||!x.et)return o;const a=dnum(x.ef),b=Math.min(dnum(x.et),a+800);for(let d=a;d<=b;d++)if(x.dow.indexOf(String(isoDow(d)))>=0)o.push(dstr(d));return o;}
/* 같은 편명 · 같은 출발지로 같은 날 뜨는 다른 편이 있는지(기록이 섞이므로 막음) */
function chxClash(x){const ds=chxDates(x);for(const d of ds){const n=dnum(d),dw=String(isoDow(n));for(const p of allPats()){if(p.id===x.id||p.fn!==x.fn||p.fr!==x.fr||p.dow.indexOf(dw)<0)continue;
    const s=p.sn==='*'?{from:'0000',to:'9999'}:DB.seasons.find(q=>q.id===p.sn);if(!s||d<s.from||d>s.to||(p.ef&&d<p.ef)||(p.et&&d>p.et))continue;return d;}}return null;}
/* ═════════ 사용자 · 권한 ═════════
   DB.adm.on 이 0이면 누구나 모든 편을 입력할 수 있음. 관리자를 등록하면 켜지고, 이름(+비밀번호)으로 들어온 사람의 권한대로 화면에서 막음 */
const ROLE={A:'관리자',E:'입력',V:'조회'};
/* 화면별 권한(v3.2): 사용자 기록의 pg = 사용할 수 있는 화면 목록(없으면 전체). 등록되지 않은 사람은 adm.gp. 화면에서만 막는 방식 */
const PGN={todo:'홈',msg:'Garrula(업무 연락)',dash:'영업 대시보드',sis:'영업 실적 분석',prm:'홍보 · 마케팅',entry:'예약 입력',fare:'운임 비교',gpl:'단체 · 인센티브',net:'노선망 · 공항 정보',slot:'슬롯 관리',mkt:'시장 분석',sup:'공급 동향(최신)',chart:'바차트',stn:'지점 현황',srp:'지점 보고',skp:'지점 성과',rtk:'정기 업무',sft:'근무표',kpi:'경영 지표',bud:'사업계획 대비 실적',live:'실시간 운항',sched:'스케줄',fleet:'기재',cfg:'설정',itg:'연계 현황',adm:'관리자'},PAGES=Object.keys(PGN),PGDER={sup:1,srp:1,skp:1,rtk:1,itg:1,adm:1},PAGES_SEL=PAGES.filter(k=>!PGDER[k]);   // 지점 보고 · 성과 · 정기 업무는 지점 현황 권한을 따르므로 권한 선택 목록에서는 뺌
/* 권한 전체 해제(시험 단계): 켜져 있으면(기본) 사용자 권한 · 화면 제한 · 매출 보기 제한 없이 누구나 모든 화면 · 매출 · 입력 · 관리 가능. 「설정 → 권한 해제」에서 끔 */
const AUTH={ok:false,test:false};   // 로그인 상태(화면 안에서만 유지)
// 모든 권한 해제: 계정이 없으면 기본으로 켜짐(시연 · 혼자 쓰기), 계정이 생기면 관리자가 직접 켠 경우(1)만
const openAll=()=>!!DB.ui&&(DB.ui.openAll===1||(DB.ui.openAll!==0&&!(DB.adm&&DB.adm.on&&Object.values(DB.adm.users||{}).some(x=>!x.del))));
function canPage(k){if(typeof window!=='undefined'&&window.SD_APP==='g')return ['msg','wk','og'].includes(k);   // 3.87.0 D6 4-2: Garrula 단독 앱 — 메신저 · 결재 · 조직도만
  {const M=typeof window!=='undefined'&&window.__gsrv&&Array.isArray(window.__mods)?window.__mods:null;if(M&&!['todo','cal','aud','wl','msg','my','adm','acl','fm'].includes(k)&&!(k==='crw'&&['fc','cc'].includes(window.__job||''))){const pk={sup:'mkt',srp:'stn',skp:'stn',rtk:'stn',itg:'cfg',gw:'wk',mt:'wk',eln:'trn',tsc:'trn',qlf:'trn'}[k]||k;if(!M.includes(pk))return false;}}   // 3.89.0 D5 부서별 메뉴(서버 acl/me의 mods — 관리자는 null)
  if(k==='msg'&&DB.cfg&&DB.cfg.msgHide)return false;
  if(k==='prm')return typeof window!=='undefined'&&!!window.__gsrv&&((typeof GS!=='undefined'&&GS.me&&GS.me.mk)||(window.__mktLv||0)>=2);   // 3.95.0 D2 홍보 · 마케팅: mkt 권한 2(조회) 이상
  if(k==='pay')return typeof window!=='undefined'&&!!window.__gsrv&&((typeof GS!=='undefined'&&GS.me&&GS.me.mk)||(window.__payLv||0)>=2||(window.__attLv||0)>=4);   // 3.46.2 급여 작업 · 근태 마감
  if(k==='hrm')return typeof window!=='undefined'&&!!window.__gsrv&&((typeof GS!=='undefined'&&GS.me&&GS.me.mk)||(window.__hrLv||0)>=2);   // 3.46.1 인사 관리: 인사 권한 2(조회) 이상
  if(k==='crw')return typeof window!=='undefined'&&!!window.__gsrv&&((typeof GS!=='undefined'&&GS.me&&GS.me.mk)||(window.__crewLv||0)>=2||['fc','cc'].includes(window.__job||''));   // 3.47.0 승무원 스케줄: 승무원 본인 · 스케줄 담당(crew 2 이상)
  if(k==='acl')return typeof window!=='undefined'&&!!window.__gsrv&&!!window.__gadm;
  if(k==='fm')return typeof window!=='undefined'&&!!window.__gsrv&&!!(window.__gadm||window.__gfm);   // 3.57.0 양식 관리 담당자   // 3.46.0 권한 관리: 서버 · 관리자(메이커)만
  if(k==='gw'||k==='wk'||k==='rq'||k==='gd'||k==='rs'||k==='ct'||k==='mt'||k==='og'||k==='bd'||k==='sv'||k==='my'||k==='cert'||k==='att'||k==='trn'||k==='eln'||k==='tsc'||k==='qlf'||k==='cal'||k==='aud'||k==='wl')return typeof window!=='undefined'&&!!window.__gsrv;   // 3.46.0 그룹웨어: 서버(Garrula)를 쓰는 사이트에서만 — 단독 파일 시연판에서는 숨김   // 3.38.0 업무 연락: 「설정 → 공통」에서 메뉴를 끌 수 있음
  if(k==='sup')return canPage('mkt');if(k==='itg')return canPage('cfg');if(k==='adm'){if(!(DB.adm&&DB.adm.on)||!loggedIn())return false;const x=meUser();return !!x&&x.role==='A';}   // 3.37.1: 「모든 권한 해제」와 무관하게 실제 로그인한 관리자만 · 3.37.0 관리자 페이지: 계정을 쓰는 상태의 관리자만
     // 연계 현황(3.34.0)은 설정 권한을 따름
  if(k==='srp'||k==='skp'||k==='rtk')return canPage('stn');   // 운송 화면(3.27.0)은 지점 현황 권한을 따름
    // 공급 동향은 시장 분석 권한을 따름
  if(openAll()&&PGN[k])return true;const A=DB.adm;if(!A||!A.on||!PGN[k])return true;const x=loggedIn()?meUser():null;if(x)return x.role==='A'||x.pg==null||x.pg.split(',').includes(k);return A.gp==null||A.gp.split(',').includes(k);}
/* 기획 자료(v3.2): 공항 운영 정보 apx · 검토 노선 rts · 항속거리 rng · 슬롯 slt — 기록마다 u · by, 대장 파일로 팀 공유 */
const PLN=['apx','rts','rng','slt','far','agy','cst','rpm','fsv','fst','sop','dsr','irr','stc','rsc','act','aud','sft','opx','opd','rtk','rtd','srp','org','bdg','ses','ntc'];   // 3.37.0 ses 접속 현황 · ntc 공지(관리자 페이지)
   // org · bdg = 조직 · 조직 예산과 실적(3.29.1)   // opx = 편별 운항 실적 직접 입력 · opd = 날짜별 자동 누적(3.27.0) · rtk/rtd = 정기 업무 · 완료 · srp = 지점 보고 메모   // sft = 근무표(3.25.0)   // aud = 보안 기록(로그인 · 계정 · 권한, 3.23.0)   // act = 홈 조치 기록(3.23.0)
/* 항속거리 점검(v3.4): 노선망 「항속거리」에 기종별 거리를 입력하면 그 거리(항로 여유율 반영)와 두 공항 간 대권거리로 판정.
   입력이 없는 기종은 B737만 예전 비행시간 기준(설정값)으로 판정 */
let _ll=null;function aptLL(c){if(!_ll){_ll={};try{for(const ln of GEO.apt.split('\n')){const a=ln.split('\t');if(a.length>6)_ll[a[0]]=[+a[5],+a[6]];}}catch(e){}}const x=DB.apx&&DB.apx[c];return _ll[c]||(x&&x.pos?x.pos:null);}
function gcKm(a,b){const P=aptLL(a),Q=aptLL(b);if(!P||!Q)return null;const r=Math.PI/180,d1=(Q[0]-P[0])*r,d2=(Q[1]-P[1])*r,h=Math.sin(d1/2)**2+Math.cos(P[0]*r)*Math.cos(Q[0]*r)*Math.sin(d2/2)**2;return 2*6371.0088*Math.asin(Math.min(1,Math.sqrt(h)));}
function rngOf(type,ri){const g=DB.rng&&DB.rng[type],r=(g&&g.r)||[];const e=r[(ri||1)-1]&&r[(ri||1)-1].km>0?r[(ri||1)-1]:r.find(x=>x&&x.km>0);if(!e)return null;const mg=(DB.rng._p&&DB.rng._p.mg)||0;return {nm:e.nm||'항속거리',km:e.km,eff:e.km*(1-mg/100),mg};}
const _rgc={};function rngMsg(t,l,R){const g=rngOf(t.type,R.ri),k=l.from+'-'+l.to,km=_rgc[k]!=null?_rgc[k]:(_rgc[k]=gcKm(l.from,l.to));
  if(g&&km!=null){if(km>g.eff)return `${TYPES[t.type].name} 항속거리 초과 (대권거리 ${Math.round(km).toLocaleString()} km / 기준 ${Math.round(g.eff).toLocaleString()} km · ${g.nm}${g.mg?` · 여유율 ${g.mg}%`:''})`;return null;}
  if(!isWide(t.type)&&R.max&&l.arr0-l.dep0>=R.max)return `B737 비행시간 기준 초과 (비행 ${dur(blk(l))} · 기준 ${dur(R.max)} · 항속거리 미입력)`;return null;}
/* 3.44.14(S52-01): 새 항목 번호(P · B …) — 여러 창이 같은 번호를 주지 않게, 번호를 쓸 때마다 다른 창에 알리고(BroadcastChannel) 받은 가장 큰 번호 다음부터 씀.
   그래도 겹치면(거의 같은 순간) 창 사이 합치기(syncMerge)가 한쪽에 새 번호를 줌 */
let SEQSEEN=0;const SEQBC=(()=>{try{const c=new BroadcastChannel('skydesk-seq');c.onmessage=e=>{const n=+((e.data||{}).n)||0;if(n>SEQSEEN)SEQSEEN=n;};return c;}catch(e){return null;}})();
const seqSeen=()=>SEQSEEN;
function seqCast(n){if(n>SEQSEEN)SEQSEEN=n;try{SEQBC&&SEQBC.postMessage({n});}catch(e){}}
function seqNext(){DB.seq=Math.max(DB.seq||0,SEQSEEN)+1;seqCast(DB.seq);return DB.seq;}
function plnInit(){for(const c of PLN)if(!DB[c])DB[c]={};}
/* 슬롯(v3.3) — DB.slt: 슬롯 한 줄 = 공항 · 시즌 · 도착/출발 · 편명 · 현지 시각 · 요일 · 기간 · 상태. '_cal|시즌' = 조정 일정 수정분, '_par' = 사용률 기준 */
const SLT_ST={P:'준비',R:'신청',K:'배정',O:'조정안',W:'대기',X:'반납',U:'거절'};
const SLT_CALN={shl:'기득권 슬롯 목록(SHL) 통지 기한',hist:'기득권 슬롯 확정 기한',sub:'초기 제출 기한',sal:'초기 배분 결과(SAL) 통지 기한',sc:'슬롯 회의(SC) 시작',srd:'시리즈 반납 기한(SRD)',hbd:'기득권 산정 기준일(HBD)'};
// IATA Calendar of Coordination Activities (2026-11-28 확인: S27 · W27 · S28 / W26은 2026-10-21 확인)
const SLT_CAL0={W26:{shl:'2026-04-13',hist:'2026-04-30',sub:'2026-05-07',sal:'2026-05-28',sc:'2026-06-09',srd:'2026-07-15',hbd:'2026-08-31'},S27:{shl:'2026-09-14',hist:'2026-10-01',sub:'2026-10-08',sal:'2026-11-05',sc:'2026-11-17',srd:'2026-12-15',hbd:'2027-01-31'},W27:{shl:'2027-04-19',hist:'2027-05-06',sub:'2027-05-13',sal:'2027-06-03',sc:'2027-06-15',srd:'2027-07-15',hbd:'2027-08-31'},S28:{shl:'2027-09-13',hist:'2027-09-30',sub:'2027-10-07',sal:'2027-11-04',sc:'2027-11-16',srd:'2027-12-15',hbd:'2028-01-31'}};
function sltCal(sn){plnInit();const o=DB.slt['_cal|'+sn];return Object.assign({},SLT_CAL0[sn]||{},(o&&o.d)||{});}
function sltRecs(){plnInit();return Object.values(DB.slt).filter(x=>x&&x.id&&x.id[0]==='S'&&!x.del);}
function sltDates(x){const s=DB.seasons.find(q=>q.id===x.sn);if(!s)return [];const a=Math.max(dnum(s.from),x.ef?dnum(x.ef):-1e9),b=Math.min(dnum(s.to),x.et?dnum(x.et):1e9),o=[];for(let d=a;d<=b;d++)if((x.dow||'').indexOf(isoDow(d))>=0)o.push(d);return o;}
// 시즌의 모든 편을 「편명|구분|공항|현지 날짜」로 찾을 수 있게 정리
function sltLegIndex(sn){const s=DB.seasons.find(q=>q.id===sn),ix={};if(!s)return ix;for(const l of genLegs((dnum(s.from)-2)*1440,(dnum(s.to)+3)*1440)){ix[l.fn+'|D|'+l.from+'|'+Math.floor((l.dep0+zoneOff(stz(l.from),l.dep0))/1440)]=l;ix[l.fn+'|A|'+l.to+'|'+Math.floor((l.arr0+zoneOff(stz(l.to),l.arr0))/1440)]=l;}return ix;}
// 요일별 시리즈 사용률: 운항 op · 결항 cx · 스케줄 없음 no · 인정 jx · 남은 횟수 rem · 현재 cur · 시즌 예상 proj · 추가 결항 여유 room · 판정 v
function sltUse(x,ix,todayN,minN,rate){const jx=new Set(String(x.jx||'').split(/[,\s]+/).filter(Boolean)),by={};
  for(const d of sltDates(x)){const w=isoDow(d),o=by[w]=by[w]||{w,tot:0,op:0,cx:0,no:0,jx:0,rem:0,past:0,mp:0};o.tot++;const l=ix[x.fn+'|'+x.ad+'|'+x.ap+'|'+d],fut=d>=todayN,ok=l&&!l.cnl;if(!fut)o.past++;
    if(ok){fut?o.rem++:o.op++;}else if(jx.has(dstr(d)))o.jx++;else{l?o.cx++:o.no++;if(!fut)o.mp++;}}
  return Object.values(by).sort((a,b)=>a.w-b.w).map(o=>{const miss=o.cx+o.no;o.ser=o.tot>=minN;o.cur=o.past?(o.past-o.mp)/o.past:1;o.proj=(o.tot-miss)/o.tot;o.room=Math.floor(o.tot*(1-rate)+1e-9)-miss;o.v=!o.ser?'시리즈 아님':o.proj+1e-9<rate?'미달':o.room<=1?'주의':'충족';return o;});}
// 시리즈 최소 횟수(IATA WASG Ed.4 8.1.1(e)): 2027년 하계(S27)부터 하계 7회 · 동계 5회, 그 전 시즌은 5회.
// 조정자 · 지역 예외는 시즌별로 따로 저장(DB.slt._par.ms[시즌]). 예전 전역 값(_par.min)은 근거를 알 수 없어 자동 적용하지 않음(3.26.4)
function sltMinStd(sn){const m=/^([SW])(\d{2})$/.exec(sn||'');if(!m)return 5;return m[1]==='S'&&+m[2]>=27?7:5;}
function sltMin(sn){const P=DB.slt._par||{},o=P.ms&&P.ms[sn];if(o>=1)return {v:+o,src:'ex'};const st=sltMinStd(sn),r={v:st,src:'std'};if(P.min>=1&&+P.min!==5)r.old=+P.min;return r;}   // 예전 전역 값은 자동 적용하지 않고 「이관 검토」로만 알림(3.26.4)
// 스케줄의 현지 운항일(일 번호): 출발은 출발 공항 현지 날짜, 도착은 도착 공항 현지 날짜(자정 넘김 반영). 시즌 밖 날짜는 뺌
function sltPatDays(p,S,ad){const a=Math.max(dnum(S.from),p.ef?dnum(p.ef):-1e9),b=Math.min(dnum(S.to),p.et?dnum(p.et):1e9),o=[],z0=dnum(S.from),z1=dnum(S.to);
  for(let d=a;d<=b;d++){if(String(p.dow).indexOf(String(isoDow(d)))<0)continue;if(ad==='D'){o.push(d);continue;}
    const sd=l2u(stz(p.fr),d,p.dep);let sa=0;for(let k=-1;k<=2;k++){sa=l2u(stz(p.to),d+k,p.arr);if(sa>=sd+20)break;}const la=Math.floor((sa+zoneOff(stz(p.to),sa))/1440);if(la>=z0&&la<=z1)o.push(la);}
  return o;}
const sltDow=ds=>[...new Set(ds.map(d=>isoDow(d)))].sort().join('');
const sltRg=ds=>{const a=Math.min(...ds),b=Math.max(...ds);return {f:dstr(a),t:dstr(b),n:ds.length};};
// 날짜 목록 → 구멍 없는 묶음(기간 · 요일로 다시 펼치면 정확히 같은 날짜 집합이 되는 단위, 3.26.4). 예: 1/4 · 1/18(월, 1/11은 이미 배정) → [1/4] · [1/18]
function sltSeg(ds){const S=new Set(ds),a=[...S].sort((x,y)=>x-y),out=[];let cur=[];
  const ok=c=>{const w=new Set(c.map(d=>isoDow(d)));for(let d=c[0];d<=c[c.length-1];d++)if(w.has(isoDow(d))&&!S.has(d))return false;return true;};
  for(const d of a){if(cur.length&&ok(cur.concat(d)))cur.push(d);else{if(cur.length)out.push(cur);cur=[d];}}if(cur.length)out.push(cur);return out;}
// 스케줄 ↔ 슬롯 대조(실제 현지 날짜 기준, 3.26.3): miss 슬롯이 없는 편 · diff 시각이 다른 편 · extra 스케줄에 없는 슬롯. 각 항목에 해당 날짜 범위 · 횟수(f · t · n)
function sltRecon(sn,ap){plnInit();const act=sltRecs().filter(x=>x.sn===sn&&'RKOW'.indexOf(x.st)>=0),lv=c=>slotLv(c,sn).v,tgt=c=>ap?c===ap:(lv(c)==='2'||lv(c)==='3'||act.some(x=>x.ap===c));
  const S=DB.seasons.find(q=>q.id===sn),miss=[],diff=[],extra=[];if(!S)return {miss,diff,extra};
  const SD={},XD={};   // 키 = 공항|구분|편명 → Map(날짜 → 스케줄 {tm, od, ty} / 슬롯 x)
  for(const p of DB.pats){if(p.sn!==sn)continue;for(const ad of ['D','A']){const c=ad==='D'?p.fr:p.to;if(!tgt(c))continue;const k=c+'|'+ad+'|'+p.fn,M=SD[k]=SD[k]||new Map(),v={tm:ad==='D'?p.dep:p.arr%1440,od:ad==='D'?p.to:p.fr,ty:p.ty};for(const d of sltPatDays(p,S,ad))M.set(d,v);}}
  for(const x of act){if(!tgt(x.ap))continue;const k=x.ap+'|'+x.ad+'|'+x.fn,M=XD[k]=XD[k]||new Map();for(const d of sltDates(x))if(!M.has(d))M.set(d,x);}
  for(const k in SD){const [c,ad,fn]=k.split('|'),X=XD[k],G={},H={};
    for(const [d,v] of SD[k]){const x=X&&X.get(d);if(!x){const g=G[v.tm+'|'+v.od]=G[v.tm+'|'+v.od]||{v,ds:[]};g.ds.push(d);}else if(x.tm!==v.tm){const h=H[x.id+'|'+v.tm]=H[x.id+'|'+v.tm]||{x,tm:v.tm,ds:[]};h.ds.push(d);}}
    for(const g of Object.values(G))for(const q of sltSeg(g.ds)){const r=sltRg(q);miss.push({ap:c,ad,fn,od:g.v.od,tm:g.v.tm,dow:sltDow(q),ty:g.v.ty,ef:r.f,et:r.t,n:r.n,ds:q});}
    for(const h of Object.values(H))for(const q of sltSeg(h.ds)){const r=sltRg(q);diff.push({x:h.x,tm:h.tm,dow:sltDow(q),d:h.x.tm-h.tm,f:r.f,t:r.t,n:r.n,ds:q});}}
  for(const x of act){if(!tgt(x.ap))continue;const M=SD[x.ap+'|'+x.ad+'|'+x.fn],ds=sltDates(x).filter(d=>!M||!M.has(d));for(const q of ds.length?sltSeg(ds):[]){const r=sltRg(q);extra.push({x,dow:sltDow(q),f:r.f,t:r.t,n:r.n,ds:q});}}
  return {miss,diff,extra};}
// 30일 이내의 슬롯 조정 일정(오늘 할 일)
function sltDue(todayStr,days){plnInit();const tn=dnum(todayStr),out=[];for(const sn of new Set([...DB.seasons.map(s=>s.id),...Object.keys(SLT_CAL0)])){const c=sltCal(sn);for(const k in SLT_CALN){if(!c[k])continue;const d=dnum(c[k])-tn;if(d>=0&&d<=days)out.push({d,sn,k,date:c[k]});}}return out.sort((a,b)=>a.d-b.d);}
/* IATA 레벨 2 · 3 공항 목록(WASG 부속 12.7) — 내장분(IATA0) 또는 붙여넣은 최신분(DB.slt._iata) 중 갱신일이 늦은 것 */
let _iataC=null,_iataK='';
function iataList(){plnInit();const o=DB.slt._iata,src=o&&o.rows&&(o.upd||'')>=IATA0.upd?o:IATA0,k=src.upd+'|'+src.rows.length+'|'+(src===IATA0?0:1);if(_iataK===k)return _iataC;const by={},n=src.seasons.length;
  for(const ln of src.rows.split('\n')){const a=ln.split('\t');if(!a[0])continue;const L={};src.seasons.forEach((s,i)=>L[s]=a[1+i]||'');by[a[0]]={L,mail:a[1+n]||'',portal:a[2+n]||'',web:a[3+n]||'',note:a[4+n]||'',city:a[5+n]||'',cty:a[6+n]||''};}
  _iataK=k;return _iataC={upd:src.upd,seasons:src.seasons,by,mine:src!==IATA0,n:Object.keys(by).length};}
// 프로그램 시즌(W26 · S27) → IATA 열(NW26 · NS27). 목록에 없는 시즌은 가장 최근 같은 계절 열로 대신함
function iataSn(sn){const I=iataList(),m=/^([SW])(\d\d)$/.exec(sn||'');if(!m)return null;if(I.seasons.includes('N'+sn))return {col:'N'+sn,exact:1};const same=I.seasons.filter(s=>s[1]===m[1]).sort();return same.length?{col:same[same.length-1],exact:0}:null;}
// 공항 슬롯 등급: 직접 입력 > IATA 목록(시즌별). 목록에 있으나 그 시즌 레벨이 비어 있으면 레벨 1(계절 한정 지정 공항)
function slotLv(c,sn){const x=DB.apx&&DB.apx[c],v=x&&x.f&&x.f.slot&&x.f.slot.v;if(v)return {v,src:'직접 입력'};const r=iataList().by[c];if(!r)return {v:'',src:''};const s=iataSn(sn);if(!s)return {v:'',src:''};const q=r.L[s.col];return {v:q==='2'||q==='3'?q:'1',src:'IATA '+s.col+(s.exact?'':' 기준'),iata:1};}
function planSave(c,k,r){plnInit();srvNeed(c,k);r.u=Date.now();if(DB.ui.me)r.by=DB.ui.me;else delete r.by;DB[c][k]=r;}
function meUser(){const A=DB.adm;if(!A||!A.on)return null;const q=DB.ui.uid&&A.users[DB.ui.uid];if(q&&!q.del)return q;if(!DB.ui.me)return null;for(const id in A.users){const x=A.users[id];if(!x.del&&x.nm===DB.ui.me)return x;}return null;}
function loggedIn(){const x=meUser();if(!x)return false;if(AUTH.test)return !x.pin||DB.ui.pin===x.pin;return AUTH.ok;}
function myRole(){if(openAll())return 'A';const A=DB.adm;if(!A||!A.on)return 'A';return loggedIn()?meUser().role:'V';}
function myStn(){const x=meUser();return x&&x.role==='E'&&x.stn?x.stn.toUpperCase().split(/[^A-Z]+/).filter(Boolean):null;}
function canEdit(fr,to){const r=myRole();if(r==='A')return true;if(r==='V')return false;const s=myStn();return !s||s.indexOf(fr)>=0||s.indexOf(to)>=0;}
function canRev(){if(openAll())return true;if(!rvReady())return false;const A=DB.adm;if(!A||!A.on)return true;if(!loggedIn())return false;const x=meUser();return x.role==='A'||!!x.rev;}
function admSig(A){if(!A)return '';const t=mkcStable(JSON.parse(JSON.stringify({on:A.on?1:0,u:A.u||0,gp:A.gp==null?null:A.gp,rv:A.rv||null,users:A.users||{}})));   /* 파일로 오간 뒤와 같게(빈 값 제거) */let h=5381;for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0;return t.length+':'+(h>>>0).toString(36);}   /* 3.37.6(S31-01): 계정 수 · 최대 시각이 아니라 내용 전체 — 병합으로 로컬에만 남은 변경을 공유 파일에 다시 씀 */
/* 3.37.2(S28-01): 자동 생성된 기본 메이커(3.37.1의 auto, 3.37.0이 만든 손대지 않은 기본값)는 받을 때도 시각 1로 본다 — 실제 변경 · 삭제를 덮지 않음 */
let LG_MKDEF='';   // pinHash('MAKER', 기본값) — 시작 때 계산
function admAutoLike(b){return !!b&&b.id==='MAKER'&&!b.del&&!b.tmp&&!b.ed&&!b.glid&&((!!b.auto&&(b.u||0)<=1)||(!!LG_MKDEF&&b.lid==='1'&&b.nm==='메이커'&&!b.dept&&!b.stn&&b.role==='A'&&(b.rev==null||b.rev===1)&&!b.rc&&b.pg==null&&b.pin===LG_MKDEF));}   /* 3.37.4(S29-01): 임시(초기화) · 시각이 1보다 큰 auto는 실제 변경. 3.37.5(S30-01): 사람이 저장한 기록(ed)은 기본값과 같아도 실제 변경 */
function admUeff(b){return admAutoLike(b)?Math.min(b.u||0,1):(b&&b.u||0);}
function mergeAdm(inc){if(!inc)return 0;const A=DB.adm=DB.adm||{on:0,u:0,users:{}};let n=0;const iu=inc.users||{},ik=Object.keys(iu),autoOnly=ik.length>0&&ik.every(k=>admAutoLike(iu[k])),hu=(autoOnly&&inc.gp==null)?Math.min(inc.u||0,1):(inc.u||0);   /* 3.37.5(S30-02): 명시적 gp가 있으면 발신 시각 그대로 */
  const lk=Object.keys(A.users||{}),la=(A.gp==null&&lk.length>0&&lk.every(k=>admAutoLike(A.users[k])))?Math.min(A.u||0,1):(A.u||0);   /* 3.37.4(S29-03): 로컬도 기본 계정만 있고 gp 미설정이면 자동 생성 시각 */
  if(hu>la){A.on=inc.on?1:0;A.u=hu;if(inc.gp==null)delete A.gp;else A.gp=inc.gp;n++;}   // 기본 계정만 든 자료는 계정 설정(gp 등)을 덮지 않음
  for(const id in iu){const a=A.users[id],b=iu[id];const bu=admUeff(b);if(!a||bu>admUeff(a)){A.users[id]=admAutoLike(b)?Object.assign({},b,{u:1,auto:1}):b;n++;}}
  if(inc.rv&&(inc.rv.u||0)>((A.rv&&A.rv.u)||0)){A.rv=inc.rv;n++;}return n;}
/* ═════════ 월 목표 ═════════  DB.tgt['FUK–ICN|2026-12']={lf,rev,pax} */
const rkOf=(a,b)=>a<b?a+'–'+b:b+'–'+a;
function tgtOf(l){const t=DB.tgt&&DB.tgt[rkOf(l.from,l.to)+'|'+l.date.slice(0,7)];return t&&t.lf!=null?t.lf:null;}
function setTgt(rk,ym,patch){const k=rk+'|'+ym,o0=DB.tgt[k],t=DB.tgt[k]=Object.assign({},o0,patch);if(t.x&&RVK&&o0&&RVS.has(o0)&&RVS.get(o0)!=='!')delete t.x;else if(t.x)rvPend(t,Object.keys(patch));for(const f in patch)if(patch[f]==null)delete t[f];t.u=editU(o0);t.e=editId();delete t.xv;if(DB.ui.me)t.by=DB.ui.me;else delete t.by;}
/* ═════════ 대시보드 집계 ═════════ */
function aggNew(k){return {k,n:0,seats:0,b:0,tg:0,tgs:0,ly:0,lyb:0,pu:0,g:0,tk:0,rev:0,anc:0,frn:0,frs:0,gt:0,gn:0,ent:0,old:0,smp:0,fl:0,fls:0,fln:0,tgb:0};}
function aggAdd(a,l,now){a.n++;const gq=grpSum(l);a.gt+=gq.tot;a.gn+=gq.nn;const e=enteredRec(l);if(e&&SF.some(k=>e[k]!=null)){a.ent++;if(e.u&&now-e.u>7*864e5)a.old++;}
  const r=salesRec(l);if(!r||r.b==null)return;const s=seatsOf(l);if(r.smp)a.smp++;a.seats+=s;a.b+=r.b;
  {const t=tgNow(r);if(t!=null){a.tg+=t*s;a.tgs+=s;a.tgb+=r.b;}}if(r.ly!=null){a.ly+=r.ly;a.lyb+=r.b;}a.pu+=r.pu||0;a.g+=r.g||0;a.tk+=r.tk||0;a.rev+=r.rev||0;a.anc+=r.anc||0;if(r.fr!=null){a.frs+=r.fr*r.b;a.frn+=r.b;}
  if(r.fl!=null){a.fl+=r.fl;a.fls+=s;a.fln++;}}
function dashAgg(legs,keyf){const m={},tot=aggNew('합계'),now=Date.now();for(const l of legs){if(l.cnl)continue;const k=keyf(l);aggAdd(m[k]=m[k]||aggNew(k),l,now);}
  const rows=Object.values(m);rows.forEach(r=>{for(const k in tot)if(k!=='k')tot[k]+=r[k];});return {rows,tot};}
function aggV(a){const lf=a.seats?a.b/a.seats*100:null;return {lf,tgd:a.tgs?(a.tgb-a.tg/100)/a.tgs*100:null,tg:a.tgs?a.tg/a.tgs:null,yoy:a.ly?(a.lyb/a.ly-1)*100:null,fare:a.frn?a.frs/a.frn:null,
  rask:a.seats&&(a.rev||a.anc)?(a.rev+a.anc)/a.seats:null,left:a.seats-a.b,entp:a.n?a.ent/a.n*100:null,flf:a.fls?a.fl/a.fls*100:null};}
/* 기준일별 예약 추이: 입력한 편만 대상으로, 기준일마다 늘어난 만큼을 더해 감 */
function curve(legs){const ev={};let seats=0,n=0;for(const l of legs){if(l.cnl)continue;const h=salesHist(l);if(!h)continue;let prev=0,any=false;
    for(const sn of Object.keys(h).sort()){const v=h[sn].b;if(v==null)continue;ev[sn]=(ev[sn]||0)+(v-prev);prev=v;any=true;}if(any){seats+=seatsOf(l);n++;}}
  let acc=0;return {seats,n,pts:Object.keys(ev).sort().map(d=>{acc+=ev[d];return {d,b:acc};})};}
/* ═════════ 팀 공유 폴더 ═════════
   사람·컴퓨터마다 자기 파일에만 쓰고(출발 월별로 나눔), 읽을 때 모든 파일을 합침 → 같은 파일을 두 사람이 동시에 쓰는 일이 없음 */
const safeNm=s=>String(s||'').replace(/[^\w가-힣]/g,'');
function claimMine(me){let n=0;const f=r=>{if(r&&!r.by){r.by=me;n++;}};for(const k in DB.sales)for(const sn in DB.sales[k])f(DB.sales[k][sn]);for(const k in DB.memo)f(DB.memo[k]);for(const k in DB.grp)f(DB.grp[k]);for(const k in DB.tgt)f(DB.tgt[k]);for(const k in DB.chx)f(DB.chx[k]);plnInit();for(const c of PLN)for(const k in DB[c])f(DB[c][k]);{const R=mkcRecs();for(const k in R)f(R[k]);}if(n){SALL=true;HALL=true;}return n;}
function hubFiles(me,dev,only){const out={},base=safeNm(me)+'_'+dev,mk=n=>out[n]=out[n]||{type:'tw-hub-data',ver:1,by:me,dev,sales:{},memo:{},grp:{},tgt:{},chx:{},n:0,mu:0,h:0},add=(o,x)=>{o.n++;const u=+x.u||0;if(u>o.mu)o.mu=u;o.h=(o.h+u%2147483647+(x.del?7:0)+(+x.xv||0)%2147483647)%2147483647;};   // 3.33.1(S21-02): h = 저장 시각 합(나머지) — 최신 시각이 같아도 한 항목의 시각이 바뀌면 파일 다시 씀
  // 예약 기록은 「출발 월 × 기준 월」 파일로 나눔 → 오늘 입력한 값은 이번 달 기준 파일(작은 파일)만 다시 씀
  const fname=(dm,sm)=>'입력_'+base+'_'+dm+'_기준'+sm+'.json';
  if(only)for(const p of only){const q=p.split('|');mk(fname(q[0],q[1]));}
  const dms=only?new Set([...only].map(p=>p.split('|')[0])):null;
  if(!srvRec('bkg'))for(const k in DB.sales){const dm=smon(k);if(dms&&!dms.has(dm))continue;const h=DB.sales[k];for(const sn in h){const r=h[sn];if(r.by!==me)continue;const sm=sn.slice(0,7);if(only&&!only.has(dm+'|'+sm))continue;const o=mk(fname(dm,sm));(o.sales[k]=o.sales[k]||{})[sn]=r;add(o,r);}}
  plnInit();const L=mk('대장_'+base+'.json');for(const c of ['memo','grp','tgt','chx',...PLN])for(const k in srvRec(c)?{}:DB[c]){const r=DB[c][k];if(r.by===me){(L[c]=L[c]||{})[k]=r;add(L,r);}}
  {const R=mkcOut(mkcRecs(me)),ks=Object.keys(R).sort();for(const k of ks){(L.mkc=L.mkc||{})[k]=R[k];add(L,R[k]);L.h=(L.h+mkcHash(k,R[k]))%2147483647;}if(ks.length)Object.defineProperty(L,'mkSig',{value:ks.map(k=>k+'\u0001'+mkcStable(R[k])).join('\u0002'),enumerable:false});}   // 3.35.3(S23-01): 서명에 정렬한 내용 문자열(mkSig, 파일에는 안 씀)   // 3.33.0: 시장 분석 설정도 자기 대장 파일에 · 3.33.2(S22-01): 키 · 내용 해시도 서명에(같은 시각 · 같은 사람인데 내용만 바뀌어도 다시 씀)
  return out;}
/* 빠진 사람 기록 복구 파일: 폴더에 그 사람 파일이 없을 때 이 컴퓨터에 남은 기록으로 만듦 */
function recoverFiles(present){const out={},day=dstr(Math.floor(Date.now()/864e5)),mk=p=>out[p]=out[p]||{type:'tw-hub-data',ver:1,by:p,dev:'rcv',rcv:1,sales:{},memo:{},grp:{},tgt:{},chx:{},n:0,mu:0},add=(o,x)=>{o.n++;if((x.u||0)>o.mu)o.mu=x.u||0;},miss=p=>p&&!present.has(safeNm(p));
  if(!srvRec('bkg'))for(const k in DB.sales){const h=DB.sales[k];for(const sn in h){const r=h[sn];if(!miss(r.by))continue;const o=mk(r.by);(o.sales[k]=o.sales[k]||{})[sn]=r;add(o,r);}}
  plnInit();for(const c of ['memo','grp','tgt','chx',...PLN])for(const k in srvRec(c)?{}:DB[c]){const r=DB[c][k];if(!miss(r.by))continue;const o=mk(r.by);(o[c]=o[c]||{})[k]=r;add(o,r);}
  {const R=mkcOut(mkcRecs());for(const k in R){const r=R[k];if(!miss(r.by))continue;const o=mk(r.by);(o.mkc=o.mkc||{})[k]=r;add(o,r);}}
  const files={};for(const p in out)files['복구_'+safeNm(p)+'_'+day+'.json']=out[p];return files;}
function masterData(){return {type:'tw-hub-master',ver:1,v:Date.now(),by:DB.ui.me||'',seq:DB.seq,seasons:DB.seasons,stn:DB.stn,tails:DB.tails,pats:DB.pats,cfg:DB.cfg,schV:DB.schV||0};}
function applyMaster(m){DB.seasons=m.seasons;DB.stn=m.stn;DB.tails=m.tails;DB.pats=m.pats;if(!m.schV&&typeof schMig==='function')schMig(DB);   // 3.29.3 이전 판이 올린 기준 스케줄이면 12월 신규 노선을 더함
  DB.seq=Math.max(DB.seq||0,m.seq||0);if(m.cfg)DB.cfg=m.cfg;DB.masterV=m.v;DB.masterBy=m.by||'';
  const ok={};DB.tails.forEach(t=>ok[t.id]=1);for(const k in DB.inst){const s=DB.inst[k];if(s.t&&s.t!=='TRAY'&&!ok[s.t])delete s.t;if(s.t0&&!ok[s.t0])delete s.t0;}DB.blocks=DB.blocks.filter(b=>ok[b.tail]);grpTouch();}

/* ═════════ 2회차: 입력 도움 · 입력 현황 · 오늘 할 일 ═════════ */
// 엑셀에서 복사한 범위(탭 · 줄바꿈) → 2차원 배열
function parseGrid(txt){const t=String(txt==null?'':txt).replace(/\r/g,'').replace(/\n+$/,'');if(t==='')return [];return t.split('\n').map(r=>r.split('\t').map(c=>c.trim().replace(/^"(.*)"$/,'$1')));}
// 칸에 입력한 글자 읽기: 빈칸 {e} · 숫자 {v} · +5 / -3 {d}(보이는 값에 더하기) · 그 밖 {bad}
function cellVal(raw){const s=String(raw==null?'':raw).replace(/[,\s%원₩명석]/g,'').replace(/[＋]/g,'+').replace(/[－−]/g,'-');if(s==='')return {e:1};
  let m=/^([+-])(\d+(?:\.\d+)?)$/.exec(s);if(m)return {d:(m[1]==='-'?-1:1)*+m[2]};if(/^\d+(?:\.\d+)?$/.test(s))return {v:+s};return {bad:1};}
const TODO={near:14,drop:5,gap:10,stale:7,ahead:60};
// 오늘 할 일: legs = 오늘부터 앞으로의 편(공항 등으로 이미 좁힌 것)
function todoList(legs,todayStr,opt){const O=Object.assign({},TODO,{nnDays:(DB.cfg&&DB.cfg.nn&&DB.cfg.nn.days)||14},opt||{}),td=dnum(todayStr),now=Date.now();
  const nn=[],drop=[],gap=[],old=[];let none=0;
  for(const l of legs){if(l.cnl)continue;const d=dnum(l.date)-td;if(d<0)continue;
    for(const x of grpFor(l)){if(x.ok)continue;const lim=x.g.tl!=null&&x.g.tl!==''?+x.g.tl:O.nnDays;if(d<=lim)nn.push({l,d,nm:x.g.nm||GTY[x.g.ty],s:x.s,lim});}
    if(l.kind==='C'||l.kind==='F')continue;
    const h=DB.sales[l.id],ks=h?Object.keys(h).sort():[],e=ks.length?h[ks[ks.length-1]]:null,s=seatsOf(l)||1;
    if(e&&e.b!=null){
      if(ks.length>1&&td-dnum(ks[ks.length-1])<=7){let p=null,pk='';for(let i=ks.length-2;i>=0;i--)if(h[ks[i]].b!=null){p=h[ks[i]].b;pk=ks[i];break;}
        if(p!=null){const dd=(e.b-p)/s*100;if(dd<=-O.drop)drop.push({l,d,a:p,b:e.b,dd,pk,k:ks[ks.length-1]});}}
      if(d<=O.near){const t0=e.tg!=null?e.tg:tgtOf(l),tg=t0==null?null:(tgNow(Object.assign({},salesRec(l)||{},{tg:t0}))||t0);if(tg!=null){const lf=e.b/s*100;if(lf<tg-O.gap)gap.push({l,d,lf,tg,gp:lf-tg});}}}
    if(d<=O.near){if(!e||!SF.some(k=>e[k]!=null))none++;else if(e.u&&now-e.u>O.stale*864e5)old.push({l,d,age:Math.floor((now-e.u)/864e5),by:e.by||''});}}
  const cx=Object.values(DB.chx||{}).filter(x=>!x.del&&x.cst==='Q'&&x.et>=todayStr&&(!O.stn||x.fr===O.stn||x.to===O.stn)).map(x=>({x,d:dnum(x.ef<todayStr?todayStr:x.ef)-td,n:chxDates(x).filter(t=>t>=todayStr).length})).sort((a,b)=>a.d-b.d);
  const byD=(a,b)=>a.d-b.d||(a.l.dep0-b.l.dep0);nn.sort(byD);drop.sort((a,b)=>a.dd-b.dd);gap.sort((a,b)=>a.gp-b.gp);old.sort((a,b)=>b.age-a.age||byD(a,b));
  return {nn,drop,gap,old,none,cx,n:nn.length+drop.length+gap.length+old.length+cx.length};}
// 입력 현황: 노선별 · 출발 주별로 예약을 입력한 편의 비율
const wkStart=n=>n-(isoDow(n)-1);
function entryStatus(legs,todayStr){const td=dnum(todayStr),w0=wkStart(td),now=Date.now(),R={};
  for(const l of legs){if(l.cnl||l.kind==='C'||l.kind==='F')continue;const dn=dnum(l.date);if(dn<td)continue;const rk=rkOf(l.from,l.to),r=R[rk]=R[rk]||{k:rk,n:0,ent:0,old:0,last:0,by:'',w:{}};
    const e=enteredRec(l),has=!!(e&&e.b!=null),wi=(wkStart(dn)-w0)/7,W=r.w[wi]=r.w[wi]||{n:0,e:0};r.n++;W.n++;
    if(has){r.ent++;W.e++;if(e.u&&now-e.u>TODO.stale*864e5)r.old++;}if(e&&e.u&&e.u>r.last){r.last=e.u;r.by=e.by||'';}}
  return Object.values(R).sort((a,b)=>a.k<b.k?-1:a.k>b.k?1:0);}
// 입력자별: 마지막 입력 · 최근 7일/30일에 입력한 칸 수
function enterers(){const now=Date.now(),P={};
  for(const k in DB.sales){const h=DB.sales[k];for(const sn in h){const r=h[sn];if(!r.u)continue;const nm=r.by||'',p=P[nm]=P[nm]||{nm,last:0,d7:0,d30:0,stn:null};if(r.u>p.last)p.last=r.u;const a=now-r.u;if(a<=7*864e5)p.d7++;if(a<=30*864e5)p.d30++;}}
  const A=DB.adm;if(A&&A.on)for(const id in A.users){const x=A.users[id];if(x.del||x.role==='V')continue;const p=P[x.nm]=P[x.nm]||{nm:x.nm,last:0,d7:0,d30:0};p.stn=x.role==='E'&&x.stn?x.stn:'전체';p.role=x.role;}
  return Object.values(P).sort((a,b)=>b.last-a.last||(a.nm<b.nm?-1:1));}

/* ═════════ 3회차: 스케줄 내보내기 · 붙여넣어 가져오기 · 대체편 ═════════ */
const SCH_COLS=['편명','출발지','도착지','출발(현지)','도착(현지)','요일','기종','적용 시작','적용 종료'];
const TYN={B737:'NB','B737-8':'NB',B738:'NB',B38M:'NB','737':'NB','7M8':'NB','738':'NB','737-8':'NB','737-800':'NB','B737-800':'NB',NB:'NB',
  'A330-300':'A333',A333:'A333','333':'A333','A330-200':'A332',A332:'A332','332':'A332','B777-300ER':'B77W',B77W:'B77W','77W':'B77W','777':'B77W','B777':'B77W','777-300ER':'B77W',
  'A330-900':'A339',A339:'A339','339':'A339','A330NEO':'A339','A330-900NEO':'A339'};
const schSort=(a,b)=>a.fr<b.fr?-1:a.fr>b.fr?1:a.to<b.to?-1:a.to>b.to?1:a.dep-b.dep||(a.fn<b.fn?-1:1);
function schRows(sn){return DB.pats.filter(p=>p.sn===sn).slice().sort(schSort).map(p=>[p.fn,p.fr,p.to,mmToClock(p.dep),mmToClock(p.arr),p.dow,PTY[p.ty]||p.ty,p.ef||'',p.et||'']);}
function schTSV(sn){return [SCH_COLS].concat(schRows(sn)).map(r=>r.join('\t')).join('\n');}
function schCSV(sn){const q=v=>/[",\n]/.test(String(v))?'"'+String(v).replace(/"/g,'""')+'"':String(v);return '﻿'+[SCH_COLS].concat(schRows(sn)).map(r=>r.map(q).join(',')).join('\r\n');}
// 시각: 09:00 · 0900 · 9:00 · 9.00 · 01:30+1 · 0.375(엑셀 숫자) · 오후 2:30
function pClock(raw){let s=String(raw==null?'':raw).trim().toUpperCase().replace(/\s*\(?\+\s*\d\)?$/,'').replace(/\s+/g,'');if(!s)return null;
  if(/^0?\.\d+$/.test(s)){const v=Math.round(+s*1440);return v>=0&&v<1440?v:null;}
  let pm=null;s=s.replace(/^(오전|AM)|(AM)$/,()=>{pm=0;return '';}).replace(/^(오후|PM)|(PM)$/,()=>{pm=1;return '';});
  const m=/^(\d{1,2})[:.](\d{2})(?::\d{2})?$/.exec(s)||/^(\d{1,2})(\d{2})$/.exec(s);if(!m)return null;let h=+m[1];const mi=+m[2];
  if(pm!=null){if(h<1||h>12)return null;h=h%12+(pm?12:0);}if(h>23||mi>59)return null;return h*60+mi;}
// 요일: 1234567 · 매일 · D · 1.3.5.7 · x2x4x6x · 월수금 · 월~금 · 1-5 · MON/WED
const DWN={'월':1,'화':2,'수':3,'목':4,'금':5,'토':6,'일':7,MON:1,TUE:2,WED:3,THU:4,FRI:5,SAT:6,SUN:7,MO:1,TU:2,WE:3,TH:4,FR:5,SA:6,SU:7};
function pDow(raw){let s=String(raw==null?'':raw).trim().toUpperCase().replace(/요일/g,'');if(!s)return null;
  if(/^(매일|DAILY|D|ALL|EVERYDAY|EVERY DAY)$/.test(s))return '1234567';
  const rg=/^([1-7]|[월화수목금토일]|MON|TUE|WED|THU|FRI|SAT|SUN)\s*[-~]\s*([1-7]|[월화수목금토일]|MON|TUE|WED|THU|FRI|SAT|SUN)$/.exec(s);
  if(rg&&!(s.length===7&&/^[1-7.\-X]+$/.test(s))){const a=+rg[1]||DWN[rg[1]],b=+rg[2]||DWN[rg[2]];if(a&&b){let o='';for(let d=a;;d=d%7+1){o+=d;if(d===b)break;}return o.split('').sort().join('');}}
  const set=new Set();let bad=false;
  s.replace(/MON|TUE|WED|THU|FRI|SAT|SUN|[월화수목금토일]|[1-7]|[0.\-X/,·\s]|./g,t=>{const v=/^[1-7]$/.test(t)?+t:DWN[t];if(v)set.add(v);else if(!/^[0.\-X/,·\s]$/.test(t))bad=true;return '';});
  if(bad||!set.size)return null;return [...set].sort().join('');}
function pType(raw){const s=String(raw==null?'':raw).trim().toUpperCase().replace(/\s+/g,'');if(!s)return '';return TYN[s]||(PTY[s]?s:null);}
function pDate(raw){const s=String(raw==null?'':raw).trim();if(!s)return '';const m=/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);if(!m)return null;const y=+m[1],mo=+m[2],d=+m[3];
  const t=new Date(Date.UTC(y,mo-1,d));return t.getUTCMonth()===mo-1&&t.getUTCDate()===d?y+'-'+pad(mo)+'-'+pad(d):null;}
const SCH_HDR=[['fn',/편명|FLT|FLIGHT|^FN$|^NO\.?$/],['fr',/출발지|출발\s*공항|^FROM$|ORIG|DEP\s*(STN|APT|AIRPORT)|^DEP$/],['to',/도착지|도착\s*공항|^TO$|DEST|ARR\s*(STN|APT|AIRPORT)|^ARR$/],
  ['dep',/출발|STD|ETD|DEP\s*TIME|DEPARTURE/],['arr',/도착|STA|ETA|ARR\s*TIME|ARRIVAL/],['dow',/요일|DOW|DAYS|FREQ|운항일/],['ty',/기종|EQP|EQUIP|TYPE|ACFT|A\/C|AIRCRAFT/],
  ['ef',/시작|EFF|FROM\s*DATE|VALID\s*FROM|BEGIN|START/],['et',/종료|DISC|UNTIL|TO\s*DATE|VALID\s*TO|^END$/]];
// 붙여넣은 표 → 줄마다 {fn,fr,to,dep,arr,dow,ty,ef,et,err[],note[]}
function schParse(txt){const G=parseGrid(txt).filter(r=>r.some(c=>c!==''));if(!G.length)return {rows:[],map:null,head:false};
  const h0=G[0].map(c=>String(c).trim().toUpperCase()),map={};let hit=0;
  h0.forEach((c,i)=>{if(!c||pClock(c)!=null)return;for(const [k,re] of SCH_HDR)if(!(k in map)&&re.test(c)){map[k]=i;hit++;break;}});
  const head=hit>=3&&['fn','fr','to','dep','arr','dow'].every(k=>k in map);const M=head?map:{fn:0,fr:1,to:2,dep:3,arr:4,dow:5,ty:6,ef:7,et:8};
  const newApt=new Set(),rows=[];
  G.slice(head?1:0).forEach((r,i)=>{const g=k=>M[k]==null?'':String(r[M[k]]==null?'':r[M[k]]).trim(),x={ln:i+1+(head?1:0),err:[],note:[],raw:r.join(' | ')};
    let fn=g('fn').toUpperCase().replace(/\s+/g,'');if(/^\d{1,4}$/.test(fn)){fn='TW'+fn;x.note.push('편명 앞에 TW 추가');}if(!/^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(fn))x.err.push(fn?`편명 「${g('fn')}」을 인식할 수 없음`:'편명이 비어 있음');x.fn=fn;
    ['fr','to'].forEach(k=>{const c=g(k).toUpperCase();x[k]=c;if(!/^[A-Z]{3}$/.test(c)){x.err.push(`${k==='fr'?'출발지':'도착지'} 「${g(k)}」는 공항 코드 3글자가 아님`);return;}
      if(!DB.stn[c]){if(APT[c]){newApt.add(c);x.note.push(`${c} ${APT[c][0]} 공항을 취항지에 새로 추가`);}else x.err.push(`${c} 공항 미등록 — 「취항지」에 먼저 추가해 주세요`);}});
    if(x.fr&&x.fr===x.to)x.err.push('출발지와 도착지가 같음');
    x.dep=pClock(g('dep'));x.arr=pClock(g('arr'));if(x.dep==null)x.err.push(`출발 시각 「${g('dep')}」을 인식할 수 없음`);if(x.arr==null)x.err.push(`도착 시각 「${g('arr')}」을 인식할 수 없음`);
    x.dow=pDow(g('dow'));if(!x.dow)x.err.push(`요일 「${g('dow')}」을 인식할 수 없음`);
    const ty=pType(g('ty'));if(ty===null)x.err.push(`기종 「${g('ty')}」을 인식할 수 없음`);x.ty=ty||'';
    x.ef=pDate(g('ef'));x.et=pDate(g('et'));if(x.ef===null)x.err.push(`적용 시작 「${g('ef')}」 — 2026-11-01처럼 입력해 주세요`);if(x.et===null)x.err.push(`적용 종료 「${g('et')}」 — 2026-11-01처럼 입력해 주세요`);
    if(x.ef&&x.et&&x.ef>x.et)x.err.push('적용 시작이 종료보다 늦음');
    rows.push(x);});
  return {rows,map:M,head,newApt:[...newApt]};}
const SCH_F=[['dep','출발',v=>mmToClock(v)],['arr','도착',v=>mmToClock(v)],['dow','요일',v=>v==='1234567'?'매일':v.split('').map(d=>DOWK[d]).join('')],['ty','기종',v=>PTY[v]||v],['ef','적용 시작',v=>v||'처음부터'],['et','적용 종료',v=>v||'끝까지']];
// 지금 시즌과 비교: mode 'all' = 붙인 표가 시즌 전체(없는 편은 삭제) · 'add' = 추가 · 수정만
function schDiff(sn,P,mode){const ok=P.rows.filter(r=>!r.err.length),cur=DB.pats.filter(p=>p.sn===sn),gk=x=>x.fn+'|'+x.fr+'|'+x.to,G={};
  ok.forEach(r=>{if(!r.ty){const o=cur.find(p=>gk(p)===gk(r));r.ty=o?o.ty:'NB';if(!o)r.note.push('기종이 비어 있어 B737로 입력');}});
  const sig=x=>[x.dep,x.arr,x.dow,x.ty,x.ef||'',x.et||''].join('|');
  cur.forEach(p=>{(G[gk(p)]=G[gk(p)]||{o:[],n:[]}).o.push(p);});ok.forEach(r=>{(G[gk(r)]=G[gk(r)]||{o:[],n:[]}).n.push(r);});
  const same=[],chg=[],add=[],del=[],dup=[];
  for(const k in G){const g=G[k],seen=new Set();g.n=g.n.filter(r=>{const q=sig(r);if(seen.has(q)){dup.push(r);return false;}seen.add(q);return true;});
    const o=g.o.slice(),n=[];g.n.forEach(r=>{const i=o.findIndex(p=>sig(p)===sig(r));if(i>=0){same.push({p:o[i],r});o.splice(i,1);}else n.push(r);});
    o.sort((a,b)=>a.dep-b.dep);n.sort((a,b)=>a.dep-b.dep);const m=Math.min(o.length,n.length);
    for(let i=0;i<m;i++)chg.push({p:o[i],r:n[i],f:SCH_F.filter(f=>(o[i][f[0]]||'')!==(n[i][f[0]]||'')).map(f=>({k:f[1],a:f[2](o[i][f[0]]),b:f[2](n[i][f[0]])}))});
    n.slice(m).forEach(r=>add.push({r}));if(mode==='all')o.slice(m).forEach(p=>del.push({p}));}
  const bs=(a,b)=>schSort(a.p||a.r,b.p||b.r);chg.sort(bs);add.sort(bs);del.sort(bs);
  return {sn,mode,same,chg,add,del,dup,bad:P.rows.filter(r=>r.err.length),newApt:P.newApt.filter(c=>ok.some(r=>r.fr===c||r.to===c)),total:P.rows.length};}
function schApply(D,label){const sn=D.sn,before=DB.pats.filter(p=>p.sn===sn);
  toTrash('sched',label||`${sn} 시즌 스케줄 — 붙여넣기 전 ${before.length}줄`,{sn,pats:before});
  D.newApt.forEach(c=>{if(!DB.stn[c]&&APT[c])DB.stn[c]={n:APT[c][0],z:APT[c][1],kr:APT[c][2]};});
  const pick=r=>({dep:r.dep,arr:r.arr,dow:r.dow,ty:r.ty,ef:r.ef||'',et:r.et||'',src:'I'});
  D.chg.forEach(x=>Object.assign(x.p,pick(x.r)));
  D.add.forEach(x=>DB.pats.push(Object.assign({id:'P'+(seqNext()),sn,fn:x.r.fn,fr:x.r.fr,to:x.r.to},pick(x.r))));
  const dl=new Set(D.del.map(x=>x.p.id));if(dl.size)DB.pats=DB.pats.filter(p=>!dl.has(p.id));
  return {chg:D.chg.length,add:D.add.length,del:dl.size,apt:D.newApt.length};}
// 대체편: 같은 구간(원하면 같은 도시 공항 포함)의 앞뒤 편과 잔여석
const CITY={ICN:'SEL',GMP:'SEL',NRT:'TYO',HND:'TYO',KIX:'OSA',ITM:'OSA',UKB:'OSA',TPE:'TPE',TSA:'TPE',PVG:'SHA',SHA:'SHA',PEK:'BJS',PKX:'BJS',BKK:'BKK',DMK:'BKK',CGK:'JKT',HLP:'JKT',KUL:'KUL',SZB:'KUL',SGN:'SGN',DAD:'DAD',HAN:'HAN',CTS:'SPK',OKD:'SPK',NGO:'NGO',NKM:'NGO'};
const cityOf=c=>CITY[c]||c;
function altFlights(l,legs,opt){const O=Object.assign({days:2,city:0},opt||{}),d0=dnum(l.date),same=(a,b)=>a===b||(O.city&&cityOf(a)===cityOf(b));
  return legs.filter(x=>x.id!==l.id&&x.kind!=='F'&&Math.abs(dnum(x.date)-d0)<=O.days&&same(x.from,l.from)&&same(x.to,l.to)).sort((a,b)=>a.dep-b.dep).map(x=>{
    const r=salesRec(x),s=seatsOf(x),b=r&&r.b!=null?r.b:null;return {l:x,seats:s,b,left:x.cnl?0:b==null?null:Math.max(0,s-b),smp:!!(r&&r.smp),dd:dnum(x.date)-d0,dt:x.dep-l.dep};});}

/* ═════════ 4회차: 매출 암호 잠금 ═════════
   매출 · 운임 · 계약 금액 칸만 기록마다 AES-GCM으로 잠가(x) 저장 · 공유한다. 화면 메모리에는 풀린 값이 있고, 저장 · 공유 · 백업으로 나갈 때 평문을 뺀다.
   키(무작위 256비트)는 암호에서 만든 키(PBKDF2-SHA256)로 싸서 DB.adm.rv.wk에 둔다 → 암호를 변경해도 기록을 다시 잠글 필요가 없다. */
const RVF={sales:['fr','rev','anc','hx'],chx:['camt'],tgt:['rev']},RVSALL=['fr','rev','anc','hx','camt'];
let RVK=null,RVRAW=null;let RVS=new WeakMap();const rvReset=()=>{RVS=new WeakMap();};   // RVS: 기록 → 마지막으로 잠그거나 푼 내용('!' = 이 키로 못 풂)
const rvCfg=()=>(DB.adm&&DB.adm.rv)||null,rvOn=()=>{const r=rvCfg();return !!(r&&r.on);},rvReady=()=>!rvOn()||!!RVK;
const SUB=()=>(typeof crypto!=='undefined'&&crypto.subtle)||null;
const b64=u8=>{let t='';for(let i=0;i<u8.length;i++)t+=String.fromCharCode(u8[i]);return btoa(t);},ub64=t=>{const b=atob(t),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
async function rvKek(pass,salt,it){const km=await SUB().importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);return SUB().deriveKey({name:'PBKDF2',salt,iterations:it,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
async function rvEnc(key,u8){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=new Uint8Array(await SUB().encrypt({name:'AES-GCM',iv},key,u8)),o=new Uint8Array(12+ct.length);o.set(iv);o.set(ct,12);return b64(o);}
async function rvDec(key,t){const u=ub64(t);return new Uint8Array(await SUB().decrypt({name:'AES-GCM',iv:u.slice(0,12)},key,u.slice(12)));}
const rvImp=raw=>SUB().importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt']);
async function rvHold(raw){RVRAW=raw;RVK=await rvImp(raw);}
function rvForget(){RVK=null;RVRAW=null;}
// 잠금 켜기(raw 없음 = 새 키) · 암호 변경(raw = 지금 키, 기록은 그대로)
async function rvSetup(pass,raw){if(!SUB())throw new Error('nocrypto');raw=raw||crypto.getRandomValues(new Uint8Array(32));const salt=crypto.getRandomValues(new Uint8Array(16)),it=200000,kek=await rvKek(pass,salt,it);await rvHold(raw);
  DB.adm=DB.adm||{on:0,u:0,users:{}};DB.adm.rv={on:1,salt:b64(salt),it,wk:await rvEnc(kek,raw),ck:await rvEnc(RVK,new TextEncoder().encode('tw-rv')),u:Date.now(),by:DB.ui.me||''};return raw;}
async function rvUnlock(pass){const r=rvCfg();if(!r||!r.on||!SUB())return null;try{const kek=await rvKek(pass,ub64(r.salt),r.it),raw=await rvDec(kek,r.wk);await rvHold(raw);return raw;}catch(e){return null;}}
// 기억해 둔 키가 지금 잠금과 맞는지 확인하고 씀
async function rvUse(raw){const r=rvCfg();if(!r||!r.on||!raw||!SUB())return false;try{const k=await rvImp(raw);await rvDec(k,r.ck);RVRAW=raw;RVK=k;return true;}catch(e){return false;}}
// 잠금 해제(끄기): 키를 공개해 남아 있는 잠긴 값을 누구나 풀 수 있게 함
function rvOff(){if(!RVRAW)return false;DB.adm.rv={on:0,dk:b64(RVRAW),u:Date.now(),by:DB.ui.me||''};return true;}
// 받은 설정에 맞춰 키 상태를 정리(다른 사람이 잠금을 켜거나 끄거나 새 키로 변경했을 때)
async function rvSync(){const r=rvCfg();if(!r||!SUB())return;if(!r.on){if(r.dk&&!RVK){try{await rvHold(ub64(r.dk));}catch(e){}}return;}
  if(RVK){try{await rvDec(RVK,r.ck);}catch(e){rvForget();}}}
const rvPlain=(r,F)=>{let o=null;for(const f of F)if(r[f]!=null)(o=o||{})[f]=r[f];return o;};
function* rvRecs(){for(const k in DB.sales){const h=DB.sales[k];for(const sn in h)yield [h[sn],RVF.sales,k,sn];}for(const k in DB.chx)yield [DB.chx[k],RVF.chx];for(const k in DB.tgt)yield [DB.tgt[k],RVF.tgt];}
async function rvBatch(jobs){for(let i=0;i<jobs.length;i+=4000)await Promise.all(jobs.slice(i,i+4000).map(f=>f()));}
// 저장 · 공유 직전에 부름. 키가 있으면 받은 잠긴 값은 풀고 평문은 잠금. 키가 없으면 남의 평문 매출은 삭제하고 내 것은 이 PC에만 둠(pend)
async function rvPass(){const on=rvOn(),me=DB.ui.me||'',R={sealed:0,opened:0,pend:0,purged:0,fail:0};if(!rvCfg()||!SUB())return R;
  const touch=(k,sn,r)=>{if(k)stouch(k,sn,!!me&&r.by===me);};
  if(RVK){const jo=[];for(const [r,F,k,sn] of rvRecs())if(r.x&&!RVS.has(r))jo.push(async()=>{try{const sig=new TextDecoder().decode(await rvDec(RVK,r.x)),p=JSON.parse(sig),xp=r.xp||[];for(const f of F)if(p[f]!=null&&xp.indexOf(f)<0)r[f]=p[f];RVS.set(r,xp.length?'~'+sig:sig);if(xp.length){const nw=xp.some(f=>r[f]!=null);delete r.xp;if(nw)r.xv=Math.max(Date.now(),(r.xv||0)+1);touch(k,sn,r);}R.opened++;}catch(e){RVS.set(r,'!');delete r.xp;R.fail++;}});
    await rvBatch(jo);const js=[];
    for(const [r,F,k,sn] of rvRecs()){const p=rvPlain(r,F),st=RVS.get(r);
      if(!on){if(r.x&&st!=='!'){delete r.x;RVS.delete(r);touch(k,sn,r);R.opened++;}continue;}
      if(!p){if(r.x&&st&&st!=='!'){delete r.x;RVS.delete(r);touch(k,sn,r);}continue;}
      const sig=JSON.stringify(p);if(r.x&&st===sig)continue;js.push(async()=>{r.x=await rvEnc(RVK,new TextEncoder().encode(sig));RVS.set(r,sig);touch(k,sn,r);R.sealed++;});}
    await rvBatch(js);}
  else if(on)for(const [r,F,k,sn] of rvRecs()){const pl=rvPlain(r,F);if(!pl)continue;if((r.by||'')!==me){for(const f of F)delete r[f];touch(k,sn,r);R.purged++;}else{R.pend++;if(r.x)rvPend(r,Object.keys(pl));}}   // 3.44.16(S54-01): 키 없이 들어온 평문(일괄 입력 · 계약 · 목표 등 어느 경로든)은 키를 기다리는 칸으로 표시
  return R;}
// 밖으로 나갈 기록(out=공유 · 백업 · 내보내기)과 이 PC 저장용 기록: 잠금이 켜져 있으면 평문 매출을 뺀 사본
// 키를 기다리는 칸(xp) 표시 — 암호문(x)이 있는 기록에서 키 없이 수정하거나 지운 칸
function rvPend(r,keys){const t=keys.filter(k=>RVSALL.indexOf(k)>=0);if(t.length)r.xp=[...new Set((r.xp||[]).concat(t))];}
function rvStrip(r,F,out){if(!rvOn())return r;let has=false;for(const f of F)if(r[f]!=null){has=true;break;}if(!has)return r;
  if(!out){const st=RVS.get(r);if(!(RVK&&r.x&&st&&st!=='!'))return r;}   // 키가 없어 잠그지 못한 내 값은 이 PC에 그대로 둬야 잃지 않음
  const o={};for(const k in r)if(F.indexOf(k)<0)o[k]=r[k];if(o.xp){const d=o.xp.filter(f=>r[f]==null);if(d.length)o.xp=d;else delete o.xp;}return o;}
function rvOutSales(S,out){if(!rvOn())return S;const o={};for(const k in S){const h=S[k],g=o[k]={};for(const sn in h)g[sn]=rvStrip(h[sn],RVF.sales,out);}return o;}
function rvOutMap(M,F,out){if(!rvOn()||!M)return M;const o={};for(const k in M)o[k]=rvStrip(M[k],F,out);return o;}
function rvOutData(o,out){return rvOn()?Object.assign({},o,{sales:rvOutSales(o.sales||{},out),chx:rvOutMap(o.chx,RVF.chx,out),tgt:rvOutMap(o.tgt,RVF.tgt,out)}):o;}

/* ═════════ 4회차: 변경 이력 ═════════
   다른 날의 값은 기준일 기록 자체가 이력. 같은 기준일 안에서 덮어쓴 값만 기록에 남긴다: h=[[이전 값을 입력한 때, 입력한 사람, {항목: 이전 값}], …](매출 항목은 hx — 잠금 대상). */
const HMAX=10,RVSF=['fr','rev','anc'];
function histPut(prev,r,keys){if(!prev){delete r.h;delete r.hx;return;}const d={},dx={};let n=0,nx=0;
  for(const k of keys){const a=prev[k]==null?null:prev[k],b=r[k]==null?null:r[k];if(a===b)continue;if(RVSF.indexOf(k)>=0){dx[k]=a;nx++;}else{d[k]=a;n++;}}
  const e=o=>[prev.u||0,prev.by||'',o];
  if(n)r.h=(prev.h||[]).concat([e(d)]).slice(-HMAX);else if(prev.h)r.h=prev.h;else delete r.h;
  if(nx)r.hx=(prev.hx||[]).concat([e(dx)]).slice(-HMAX);else if(prev.hx)r.hx=prev.hx;else delete r.hx;}
// 한 편의 변경 이력: [{t,by,sn,f,a(이전 값),b(새 값)}] 최근 것부터. 매출 항목은 볼 수 있을 때만
function histOf(id){const h=DB.sales[id];if(!h)return [];const out=[],rv=canRev(),F=SF.filter(f=>rv||RVSF.indexOf(f)<0);let last=null;
  for(const sn of Object.keys(h).sort()){const r=h[sn],es=(r.h||[]).concat(rv?(r.hx||[]):[]).sort((a,b)=>a[0]-b[0]);
    // 이 기준일 안의 상태를 차례로: 이력 항목의 이전 값들 → 지금 값
    const first={};F.forEach(f=>{const e=es.find(x=>f in x[2]);first[f]=e?e[2][f]:(r[f]==null?null:r[f]);});
    const t0=es.length?es[0][0]:(r.u||0),b0=es.length?es[0][1]:(r.by||'');
    F.forEach(f=>{const a=last?last[f]:null;if(a!==first[f]&&!(a==null&&first[f]==null))out.push({t:t0,by:b0,sn,f,a,b:first[f]});});
    es.forEach((e,i)=>{const t=i+1<es.length?es[i+1][0]:(r.u||0),by=i+1<es.length?es[i+1][1]:(r.by||'');
      for(const f in e[2]){if(F.indexOf(f)<0)continue;let nv=r[f]==null?null:r[f];for(let j=i+1;j<es.length;j++)if(f in es[j][2]){nv=es[j][2][f];break;}out.push({t,by,sn,f,a:e[2][f],b:nv});}});
    last={};F.forEach(f=>last[f]=r[f]==null?null:r[f]);}
  return out.sort((x,y)=>y.t-x.t||(x.f<y.f?-1:1));}
// 내가 입력한 값을 다른 사람 기록이 덮었을 때 이 PC에 알림으로 남김
function ovwNote(k,sn,a,b){const me=DB.ui.me||'';if(!me||a.by!==me||!b.by||b.by===me)return;const d={};let n=0;
  for(const f of SF){if(RVSF.indexOf(f)>=0)continue;const x=a[f]==null?null:a[f],y=b[f]==null?null:b[f];if(x!==y){d[f]=[x,y];n++;}}
  if(!n)return;const L=DB.ui.ovw=DB.ui.ovw||[];L.unshift({k,sn,t:b.u||Date.now(),by:b.by,d});if(L.length>200)L.length=200;
  if(!(b.h||[]).some(e=>e[0]===(a.u||0))){const o={};for(const f in d)o[f]=d[f][0];b.h=[[a.u||0,a.by||'',o]].concat(b.h||[]).sort((p,q)=>p[0]-q[0]).slice(-HMAX);}}
if(typeof module!=='undefined')module.exports={rvSetup,rvUnlock,rvUse,rvOff,rvSync,rvPass,rvStrip,rvOutData,rvForget,histPut,histOf,pClock,pDow,pType,pDate,schParse,schDiff,schApply,schTSV,schCSV,altFlights,parseGrid,cellVal,todoList,entryStatus,enterers,TODO,thinSales,salesCount,salesFlag,SDM,HDM,toTrash,purgeTrash,trashList,restoreTrash,recoverFiles,hubFiles,KIND,chxNew,chxSave,chxDates,chxClash,chxList,allPats,canEdit,canRev,myRole,mergeAdm,admSig,setTgt,tgtOf,dashAgg,aggV,curve,hubFiles,claimMine,masterData,applyMaster,rkOf,grpSum,grpSave,grpNew,grpSetDate,grpMate,grpDropDate,grpDel,grpRt,grpRtUp,grpFix,dbVer,sltSeg,sltMinStd,sltMin,sltRecon,sltPatDays,grpStat,shareData,mergeShare,localNewer,enteredRec,seasonDates,nextSeasonId,setBooked,defaultDB,genLegs,autoAssign,validate,salesRec,applyCSV,moveLegs,groupOf,swapFrom,setDB:d=>{DB=d;},getDB:()=>DB,l2u,dnum,dstr,dur,hm,zoneOff,blk,begin,end,LOOK,mval,sOff};
