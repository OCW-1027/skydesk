/* ═════════ 실시간 운항 정보 (v3.6) ═════════
   공항 운항 현황(인천국제공항공사 · 한국공항공사 공공데이터 등)을 정해진 간격으로 받아 계획 스케줄과 비교 · 표시 · 전환한다.
   브라우저(파일로 연 프로그램)는 공공데이터 API를 직접 부를 수 없으므로(CORS) 아래 중 하나로 받는다.
   ① 팀 공유 폴더 + PC 자동 수집 스크립트(PowerShell, 작업 스케줄러 15분) → 「실시간_운항.json」을 읽음
   ② Google Apps Script 중계 주소(무료) → 그 주소를 불러 받음
   ③ 붙여 넣기(공항 누리집 · 엑셀 표)   ④ 예시 자료(화면 확인용) */
const LV={recs:{},raw:[],upd:0,msg:'',busy:false,timer:null,last:'',map:null,diag:null,f:'all'};
const LVS={'':'예정',BRD:'탑승 중',GCL:'탑승 마감',DLY:'지연',DEP:'출발',ARR:'도착',CNL:'결항',DIV:'회항'};
function lvCfg(){DB.live=DB.live||{};const c=DB.live.cfg=DB.live.cfg||{};const d={src:location.protocol==='https:'||!navigator.webdriver?'drive':'demo',gas:'',iv:15,auto:1,mode:1,code:'',icn:1,kac:'GMP,PUS,CJU',kacAuto:1,drv:LVRAW,kacPath:'/B551178/flight-status/info?schAirCode={AP}&schIOType={IO}&schStTime=0000&schEdTime=2359&numOfRows=100&pageNo=1&type=json',ap:''};for(const k in d)if(c[k]==null)c[k]=d[k];if(FLO_ON){if(c.src!=='off')c.src='flow';if(!c.fiv){c.iv=5;c.fiv=1;}}if(!c.srcV){if(c.src==='demo'&&location.protocol==='file:'&&!navigator.webdriver)c.src='drive';c.srcV=1;}   // PC 파일도 처음부터 웹 주소(실측)로(빌드 3.16.0)
  if(!c.drv||/github\.io\/skydesk\/?(index\.html)?$/i.test(c.drv))c.drv=LVRAW;   // 비었거나 배포 사이트 주소를 넣은 경우 실시간 파일 주소로
  if((/schEdTime=2400/.test(c.kacPath)&&!/type=/.test(c.kacPath))||/numOfRows=500/.test(c.kacPath))c.kacPath=d.kacPath;return c;}
const lvMode=()=>{const c=lvCfg();return c.src==='off'?0:+c.mode||0;};   // 0 끔 · 1 표시 · 2 실시간으로 보기
const lvView=()=>lvMode()===2;
/* ── 필드 자동 인식(기관마다 이름이 달라 여러 이름을 시험) ── */
const LVK={fn:['flightid','flightno','fltno','flight','fln','airfln','flight_id','fltid'],sch:['scheduledatetime','scheduletime','scheduledtime','std','sta','schtime','plantime','stdt','schdtime','scheduled'],
  est:['estimateddatetime','estimatedtime','changeddatetime','changedtime','etd','eta','chgtime','esttime','estimated'],act:['actualdatetime','actualtime','atd','ata','acttime'],
  rmk:['remark','rmkkor','rmk','remarkkor','status','flightstatus','fltstatus','statusko'],reg:['aircraftregno','aircraftregistration','regno','acreg','hlno','registration','aircraftno','regis'],
  gate:['gatenumber','gateno','gate'],ap:['airportcode','airport_code','apcode','arrairportcode','depairportcode','destination','origin','city','airport'],ty:['aircraftsubtype','actype','aircrafttype','aircraft']};
function lvKey(row,k){const ks=Object.keys(row),lo=ks.map(x=>x.toLowerCase().replace(/[^a-z0-9_]/g,''));const m=(LV.map&&LV.map[k])||null;if(m&&row[m]!=null)return m;
  for(const a of LVK[k]){const i=lo.indexOf(a);if(i>=0)return ks[i];}for(const a of LVK[k]){const i=lo.findIndex(x=>x.indexOf(a)>=0&&!(k==='ty'&&/reg/.test(x)));if(i>=0)return ks[i];}return null;}   // 기종 칸이 등록부호(aircraftRegNo)로 잡히지 않게(빌드 3.19.0)
/* 3.31.2(S14-02): 편 배열 판단을 첫 원소만이 아니라 원소 전체에서 — 맨 앞이 null · 숫자여도 편 객체가 하나라도 있으면 그 배열(잘못된 행은 lvHubRows에서 뺌) */
const lvIsFl=x=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).some(k=>/flight|fln|flt/i.test(k));
function lvItems(o){if(Array.isArray(o)){if(o.some(lvIsFl))return o;for(const x of o){const r=lvItems(x);if(r)return r;}return null;}
  if(o&&typeof o==='object'){for(const k of ['items','item','data','list','result','body','response']){if(o[k]!=null){const r=lvItems(o[k]);if(r)return r;}}for(const k in o){if(o[k]&&typeof o[k]==='object'){const r=lvItems(o[k]);if(r)return r;}}}return null;}
/* 'YYYYMMDDHHmm' · 'YYYY-MM-DD HH:mm' · 'HHmm'(기준일) → 공항 현지 분(일 번호×1440+분) */
function lvT(v,baseD){if(v==null)return null;const s=String(v).replace(/[^\d]/g,'');if(s.length>=12)return dnum(s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6,8))*1440+(+s.slice(8,10))*60+(+s.slice(10,12));
  if(s.length===4&&baseD!=null)return baseD*1440+(+s.slice(0,2))*60+(+s.slice(2,4));return null;}
/* 시각만 온 값(HHmm)은 계획 시각과 가장 가까운 날로 맞춤(±12시간): 계획 23:50 · 변경 00:30 → 다음 날 00:30(+40분), 계획 00:10 · 변경 23:55 → 전날(빌드 3.26.3) */
function lvNear(v,ref,baseD){const t=lvT(v,baseD);if(t==null||ref==null)return t;if(String(v).replace(/[^\d]/g,'').length!==4)return t;let x=t;while(x-ref>720)x-=1440;while(ref-x>720)x+=1440;return x;}
const lvU=(ap,loc)=>loc==null?null:loc-sOff(ap,loc-sOff(ap,loc));   // 현지 → UTC
function lvSt(t){t=String(t||'').toUpperCase();return /결항|CANCEL|CNL/.test(t)?'CNL':/회항|DIVERT|DIV/.test(t)?'DIV':/도착|착륙|ARRIV|LANDED/.test(t)?'ARR':/출발|이륙|DEPART|AIRBORNE/.test(t)?'DEP':/마감|CLOSE/.test(t)?'GCL':/탑승|BOARD/.test(t)?'BRD':/지연|DELAY/.test(t)?'DLY':'';}
/* 원자료 한 덩어리 → 표준 행. src: {name, ap(조회 공항), io:'D'|'A', date(YYYY-MM-DD), rows} */
function lvNorm(src){const out=[],bd=src.date?dnum(src.date):null;for(const r of src.rows||[]){if(r&&r.codeshare&&/slave/i.test(r.codeshare))continue;   // 공동운항 판매 편명 행은 빼고 실제 운항 편만
    const g=k=>{const key=lvKey(r,k);return key?r[key]:null;};let fn=String(g('fn')||'').toUpperCase().replace(/\s+/g,'');if(!fn)continue;
    const sch=lvT(g('sch'),bd);if(sch==null)continue;const est=lvNear(g('est'),sch,bd),act=lvNear(g('act'),sch,bd),rm=String(g('rmk')||''),q4=v=>v!=null&&String(v).replace(/[^\d]/g,'').length===4,tq=(q4(g('est'))&&est!=null&&Math.abs(est-sch)>=360)||(q4(g('act'))&&act!=null&&Math.abs(act-sch)>=360)?1:0;   // 시각만 온 값이 계획과 6시간 이상 차이 → 날짜 확인 필요(3.26.4)
    out.push({fn,ap:src.ap,io:src.io,ot:String(g('ap')||'').toUpperCase().slice(0,3),sch,est:est!=null&&est!==sch?est:null,act,st:lvSt(rm),rm,reg:String(g('reg')||'').toUpperCase().replace(/\s+/g,''),gate:String(g('gate')||''),ty:String(g('ty')||''),src:src.name,date:src.date||'',tq,raw:tq?{est:g('est'),act:g('act')}:null});}return out;}
/* 편명 맞추기: 실제 항공사 코드(설정) ↔ 스케줄 편명 코드 */
const lvNum=fn=>{const m=/^([A-Z0-9]{2})(\d{1,4})[A-Z]?$/.exec(fn);return m?{c:m[1],n:+m[2]}:null;};
function lvMatch(rows){const c=lvCfg(),own=frOwn(),real=(c.code||own).toUpperCase(),t=dnum(today()),L=genLegs((Math.min(t-2,LVH.min==null?t-2:LVH.min))*1440,(t+3)*1440).filter(l=>l.kind!=='F'),by={};
  for(const l of L){const p=lvNum(l.fn);if(p)(by[p.n]=by[p.n]||[]).push(l);}const recs={},mz=[];let hit=0,miss=0;
  for(const r of rows){const p=lvNum(r.fn);if(!p||p.c!==real){continue;}const cand=by[p.n]||[];const su=lvU(r.ap,r.sch);let best=null,bd=1e9;
    for(const l of cand){const ok=r.io==='D'?l.from===r.ap:l.to===r.ap;if(!ok)continue;const d=Math.abs(su-(r.io==='D'?l.dep0:l.arr0));if(d<bd&&d<=360){bd=d;best=l;}}
    if(!best){miss++;if(r.st!=='CNL'&&/^[A-Z]{3}$/.test(r.ot||''))mz.push({fn:r.fn,n:p.n,ap:r.ap,io:r.io,ot:r.ot,sch:r.sch,ty:r.ty,reg:r.reg});continue;}hit++;const o=recs[best.id]=recs[best.id]||{id:best.id,src:r.src};const U=v=>v==null?null:lvU(r.ap,v);
    // 인천공항 · 한국공항공사 자료에는 실제 시각 칸이 없음: 출발 · 도착 처리된 편은 「변경 시각」(없으면 계획 시각)이 공항이 발표한 실제 시각이므로 실제로만 넣고 예상은 비움(빌드 3.19.0, 예상 = 실제로 두 번 보이던 문제)
    const est=U(r.est),act=U(r.act);
    if(r.io==='D'){o.std=U(r.sch);const dn=r.st==='DEP'||r.st==='ARR';if(act!=null){o.atd=act;o.etd=est;o.acD=0;}else if(dn){o.atd=est!=null?est:o.std;o.etd=null;o.acD=1;}else{o.etd=est;o.atd=null;o.acD=0;}o.stD=r.st;o.gate=r.gate||o.gate;o.rmD=r.rm;o.tqD=r.tq||0;}
    else{o.sta=U(r.sch);const dn=r.st==='ARR';if(act!=null){o.ata=act;o.eta=est;o.acA=0;}else if(dn){o.ata=est!=null?est:o.sta;o.eta=null;o.acA=1;}else{o.eta=est;o.ata=null;o.acA=0;}o.stA=r.st;o.rmA=r.rm;o.tqA=r.tq||0;}
    if(r.reg)o.reg=r.reg;if(r.ty)o.ty=r.ty;o.st=r.st==='CNL'||o.stD==='CNL'||o.stA==='CNL'?'CNL':r.st==='DIV'||o.stD==='DIV'||o.stA==='DIV'?'DIV':o.stA==='ARR'?'ARR':o.stD==='DEP'||o.stA==='DEP'?'DEP':o.stD||o.stA||'';}
  return {recs,hit,miss,mz};}
/* 편별 실시간 시각(UTC 분): 출발 = 실제 → 예상 → 계획(도착 쪽 자료만 있으면 도착 지연만큼 추정) */
function lvTimes(l,o){if(!o)return null;const dep0=l.dep0,arr0=l.arr0;let dep=o.atd||o.etd||null,arr=o.ata||o.eta||null,estD=false;
  if(dep==null&&arr!=null){dep=arr-(arr0-dep0);estD=true;}if(dep==null)dep=dep0;if(arr==null)arr=dep+(arr0-dep0);return {dep,arr,dd:dep-dep0,da:arr-arr0,estD};}
const lvRec=id=>LV.recs[id]||null;
/* 바차트 「실시간으로 보기」: 계획은 그대로 두고 화면 · 점검에만 실시간 시각 · 결항 반영 */
function lvApply(L){if(!lvView())return L;return L.map(l=>{const o=LV.recs[l.id];if(!o)return l;const T=lvTimes(l,o),x=Object.assign({},l,{lv:o,depP:l.dep});if(o.st==='CNL'){x.cnl=1;return x;}x.dep=T.dep;x.arr=T.arr;return x;});}
/* ── 예시 자료: 오늘 앞뒤 편에 지연 · 결항 · 기재 변경을 흉내(저장 · 공유하지 않음) ── */
function lvDemo(){const t=dnum(today()),now=Math.floor(Date.now()/60000),L=genLegs((t-1)*1440,(t+2)*1440).filter(l=>l.kind!=='F'&&!l.cnl&&l.dep0>now-30*60&&l.dep0<now+30*60),recs={};
  const types={};DB.tails.forEach(x=>(types[x.type]=types[x.type]||[]).push(x));
  for(const l of L){const h=k=>hash(l.id+'lv'+k),r=h('a');let d=r<.94?Math.round(-8+h('b')*16):r<.985?Math.round(15+h('c')*20):r<.997?Math.round(40+h('d')*50):0;const cnl=r>=.997&&r<.9995,div=r>=.9995;   // 예시: 정시율 약 94%(빌드 3.17.0)
    const std=l.dep0,sta=l.arr0,etd=std+d,eta=sta+d+Math.round((h('e')-.5)*12),o={id:l.id,src:'예시',std,sta,gate:(l.from==='ICN'?String(10+Math.floor(h('g')*40)):String(1+Math.floor(h('g')*12)))};
    if(cnl){o.st='CNL';o.stD='CNL';}else{if(etd<=now){o.atd=etd;o.stD='DEP';}else{o.etd=d>=10?etd:null;o.stD=d>=otpMin()?'DLY':(etd-now<40?'BRD':'');}if(eta<=now&&!div){o.ata=eta;o.stA='ARR';}else if(etd<=now)o.eta=eta;
      o.st=div&&etd<=now?'DIV':o.stA==='ARR'?'ARR':o.stD;}
    const t0=l.tail&&tailById(l.tail);if(t0){const sw=lvDemoSw(l.date,types)[t0.id];o.reg=sw&&l.dep0>=dnum(l.date)*1440+sw.at?sw.to:t0.id;}recs[l.id]=o;}
  return recs;}
/* 예시: 날마다 같은 기종 두 대가 같은 공항에서 만난 뒤부터 맞바뀌는(기재 교체) 경우를 흉내 냄 */
const LVDS={};
function lvDemoSw(d,types){if(LVDS[d])return LVDS[d];const o={},t=dnum(d),G=genLegs((t-1)*1440,(t+2)*1440).filter(l=>l.date===d&&!l.cnl&&l.tail&&l.tail!=='TRAY'),by={};G.forEach(l=>(by[l.tail]=by[l.tail]||[]).push(l));
  for(const ty in types){const a=types[ty].filter(x=>by[x.id]);if(a.length<2||hash(d+'sw'+ty)>.7)continue;let done=false;
    for(let i=0;i<a.length&&!done;i++)for(let j=i+1;j<a.length&&!done;j++){if(o[a[i].id]||o[a[j].id])continue;const A=by[a[i].id].sort((x,y)=>x.dep-y.dep),B=by[a[j].id].sort((x,y)=>x.dep-y.dep);
      for(let p=1;p<A.length&&!done;p++)for(let q=1;q<B.length&&!done;q++){const x=A[p],y=B[q];if(x.from!==y.from||Math.abs(x.dep-y.dep)>150)continue;if(A[p-1].arr>y.dep-30||B[q-1].arr>x.dep-30)continue;
        const at=Math.min(x.dep0,y.dep0)-t*1440;o[a[i].id]={to:a[j].id,at};o[a[j].id]={to:a[i].id,at};done=true;}}}
  return LVDS[d]=o;}
/* ── 받기 ── */
const LVF='실시간_운항.json',LVCF='수집설정.json',LVRAW='https://raw.githubusercontent.com/OCW-1027/skydesk/live-data/live.json';   // GitHub에서 15분마다 받는 실시간 운항 파일
const KAC14=['GMP','PUS','CJU','TAE','KWJ','CJJ','MWX','RSU','USN','HIN','KPO','KUV','WJU','YNY'];   // 한국공항공사 관할 14개 공항
function lvKacAuto(){const t=dnum(today()),n={};try{for(const l of genLegs((t-1)*1440,(t+8)*1440))if(l.kind!=='F')for(const a of [l.from,l.to])if(KAC14.includes(a))n[a]=(n[a]||0)+1;}catch(e){}return Object.keys(n).sort((a,b)=>n[b]-n[a]);}
function lvKacList(){const c=lvCfg();return c.kacAuto?lvKacAuto():String(c.kac||'').toUpperCase().split(/[\s,]+/).filter(x=>/^[A-Z]{3}$/.test(x));}
/* 수집 스크립트가 읽는 설정 파일(공항 목록)을 수집 폴더 · 팀 공유 폴더에 씀 — 쓰기 허용이 있을 때만 */
let lvCfgLast='';
async function lvWriteCfg(){if(POP||TABOFF)return;const list=lvKacList(),txt=JSON.stringify({kac:list,auto:lvCfg().kacAuto?1:0,by:'Liberaura',upd:new Date().toISOString()},null,1),key=list.join(',');if(key===lvCfgLast)return;let ok=false;
  for(const D of [hub,LVD].filter(Boolean)){try{if(D.queryPermission&&(await D.queryPermission({mode:'readwrite'}))!=='granted')continue;if(TABOFF)return;const fh=await D.getFileHandle(LVCF,{create:true});if(TABOFF)return;const w=await fh.createWritable();if(TABOFF){try{await w.abort();}catch(_){}return;}await w.write(txt);if(TABOFF){try{await w.abort();}catch(_){}return;}await w.close();ok=true;}catch(e){}}   // 3.44.8(S46-03)
  LV.cfgOk=ok;if(ok)lvCfgLast=key;}
let LVD=null;   // 수집 폴더(팀 공유 폴더가 없을 때 직접 선택한 폴더, 읽기 전용)
async function lvDirInit(){try{const h=typeof window.showDirectoryPicker==='function'?await Store.get('lvDirH'):null;if(h&&h.queryPermission){if((await h.queryPermission({mode:'read'}))==='granted')LVD=h;else LV.dirRe=h;}}catch(e){}lvDirUI();}
function lvDirUI(){const s=$('lvDirSt');if(!s)return;s.textContent=i18nMsgL((hub?`팀 공유 폴더(${hub.name||''})에서 먼저 찾습니다. `:'')+(LVD?`수집 폴더: ${LVD.name}`:LV.dirRe?`수집 폴더(${LV.dirRe.name||''})가 연결되어 있었습니다. 「수집 폴더 재연결」을 누르세요.`:(hub?'':'수집 폴더를 아직 선택하지 않았습니다.')));$('lvDirRe').hidden=!(LV.dirRe&&!LVD);$('lvDirPick').hidden=typeof window.showDirectoryPicker!=='function';}
/* 3.31.0: 제한 시간 30초(응답이 없으면 「받지 못했습니다: 시간 초과」로 끝나 다음 갱신이 막히지 않음) · 받은 내용이 객체 · 배열이 아니면 오류 */
async function lvFetchJSON(url){const r=await netTx(url,LV.tmo||30e3,{cache:'no-store'});if(!r.ok)throw new Error(tL('응답 '+r.status,'HTTP '+r.status));const t=r.text.replace(/^\uFEFF/,'');if(/^\s*</.test(t))throw new Error('이 주소는 실시간 파일(JSON)이 아니라 웹 페이지입니다. 주소 칸을 비우면 기본 주소(GitHub 실시간 파일)로 돌아갑니다.');const o=JSON.parse(t);if(!o||typeof o!=='object')throw new Error('받은 내용이 실시간 파일 형식이 아닙니다.');return o;}
function lvReqs(){const c=lvCfg(),t=today(),d1=dstr(dnum(t)+1),q=[];const days=[t];if(new Date().getMinutes()<20||!LV.upd)days.push(d1);
  for(const d of days){const ymd=d.replace(/-/g,'');if(c.icn){q.push({name:'인천공항 출발',ap:'ICN',io:'D',date:d,path:`/B551177/statusOfAllFltDeOdp/getFltDeparturesDeOdp?searchDate=${ymd}&searchdtCode=S&passengerOrCargo=P&numOfRows=1000&pageNo=1&type=json`});q.push({name:'인천공항 도착',ap:'ICN',io:'A',date:d,path:`/B551177/statusOfAllFltDeOdp/getFltArrivalsDeOdp?searchDate=${ymd}&searchdtCode=S&passengerOrCargo=P&numOfRows=1000&pageNo=1&type=json`});}
    if(d===t)for(const ap of lvKacList())for(const io of ['D','A'])q.push({name:`${ap} ${io==='D'?'출발':'도착'}(한국공항공사)`,ap,io,date:d,path:c.kacPath.replace('{AP}',ap).replace('{IO}',io==='D'?'O':'I').replace('{DATE}',ymd)});}
  return q;}
function lvHubRows(o){LV.raw=[];let rows=[];for(const s of (o&&Array.isArray(o.src)?o.src:[])){if(!isObj(s))continue;   // 3.31.0: src가 배열이 아니거나 항목이 객체가 아니면 건너뜀
    /* 3.31.1(S13-04): 안쪽 행도 객체만, 한 출처의 정규화 실패는 그 출처만 건너뜀 */
    const it=(lvItems(s.data||s.rows||s)||[]).filter(isObj);let nr=[],er='';try{nr=lvNorm({name:s.name,ap:s.ap,io:s.io,date:s.date,rows:it});}catch(e){er='형식 오류';}
    LV.raw.push({name:s.name+(s.date?' '+String(s.date).slice(5):''),n:it.length,err:s.err||er});rows=rows.concat(nr);if(!LV.diag&&it.length)LV.diag=it[0];}return rows;}
/* 구글 드라이브 연결용 Apps Script: 수집 PC가 올린 파일을 드라이브 폴더에 저장(doPost)하고, 누구의 Liberaura든 주소로 읽음(doGet) */
function lvDrvGS(folder,token){return `// Liberaura — 구글 드라이브 연결(실시간 운항 파일 저장 · 읽기)  © ac-note.com
// 1) script.google.com → 새 프로젝트 → 이 코드를 붙여 넣기 → 저장
// 2) 배포 → 새 배포 → 유형 「웹 앱」 → 실행: 나 / 액세스: 모든 사용자 → 배포 → 권한 허용 → 웹 앱 주소(…/exec) 복사
// 3) 그 주소를 수집 폴더의 「구글드라이브_주소.txt」 첫 줄과, Liberaura 「구글 드라이브(웹 주소)」 칸에 넣기
const FOLDER_ID = '${folder||'구글 드라이브 폴더 ID'}';   // 폴더 주소 …/folders/ 뒤의 값
const TOKEN = '${token||'수집 스크립트와 같은 비밀 문자열'}';   // 올리기(저장)용 비밀 문자열 — 읽기에는 필요 없음
const NAME = '실시간_운항.json';
function doGet(e){
  const it = DriveApp.getFolderById(FOLDER_ID).getFilesByName(NAME);
  const t = it.hasNext() ? it.next().getBlob().getDataAsString('UTF-8') : JSON.stringify({src:[], err:'아직 올라온 파일이 없습니다. 수집 PC에서 수집을 실행하세요.'});
  return ContentService.createTextOutput(t).setMimeType(ContentService.MimeType.JSON);
}
function doPost(e){
  if(!e || !e.parameter || e.parameter.token !== TOKEN) return out({ok:false, err:'token'});
  const body = e.postData.contents, f = DriveApp.getFolderById(FOLDER_ID), it = f.getFilesByName(NAME);
  if(it.hasNext()) it.next().setContent(body); else f.createFile(NAME, body, MimeType.PLAIN_TEXT);
  return out({ok:true, bytes:body.length, at:new Date().toISOString()});
}
function out(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
`;}
// ── 지난 편 실적(hist/YYYY-MM-DD.json): 웹 주소(GitHub) 방식일 때, 바차트 기간 안의 지난 날짜를 받아 실제 시각으로 표시 ──
const LVH={c:{},min:null,want:''};
const lvHistBase=()=>{const d=lvCfg().drv||'';return /live\.json(\?.*)?$/.test(d)?d.replace(/live\.json(\?.*)?$/,'hist/'):null;};
function lvHistDates(){const t=dnum(today()),U=u(),s=dnum(U.start),e=s+U.days-1,out=new Set([t-1,t-2]);for(let d=Math.max(s,t-90);d<=Math.min(e,t-1);d++)out.add(d);return [...out].sort((a,b)=>a-b).slice(-35);}
async function lvHistRows(){const base=lvHistBase();if(!base)return {rows:[],days:0};const t=dnum(today()),now=Date.now(),ds=lvHistDates();let rows=[],days=0;
  await Promise.all(ds.map(async d=>{const k=dstr(d),c=LVH.c[k],fresh=c&&(c.ok?(d<t-1||now-c.at<3600e3):now-c.at<6*3600e3);if(fresh)return;
    try{const r=await netTx(base+k+'.json?t='+Math.floor(now/600000),LV.tmoH||20e3,{cache:'no-store'});if(!r.ok)throw 0;const o=JSON.parse(r.text.replace(/^\uFEFF/,''));if(!isObj(o)||!Array.isArray(o.src))throw 0;LVH.c[k]={ok:1,at:now,o};}/* 3.31.0: 지난 편 실적도 20초 제한 · 형식 검사 */catch(e){LVH.c[k]={ok:0,at:now};}}));
  const keep=LV.raw;for(const d of ds){const c=LVH.c[dstr(d)];if(c&&c.ok&&c.o){let r=[];try{r=lvHubRows(c.o);}catch(e){r=[];}if(r.length){rows=rows.concat(r);days++;}}}LV.raw=keep;   // 3.31.1(S13-04): 날짜별로 격리
  LVH.min=ds.length?ds[0]:null;LVH.want=ds.join(',');return {rows,days};}
// 바차트 기간이 받아 둔 날짜 밖(지난 날짜)으로 옮겨지면 한 번 더 받기
function lvHistWatch(){const c=lvCfg();if(c.src!=='drive'||!lvMode()||LV.busy||!LV.upd||!LVH.want)return;const w=lvHistDates().join(',');if(w!==LVH.want){LVH.want=w;setTimeout(()=>lvRefresh(false),50);}}
async function lvRefresh(manual){const c=lvCfg();if(LV.busy||c.src==='off')return;if(FLO_ON){floRefresh();return;}LV.busy=true;lvStatus(tL('받는 중…','Loading…'));let rows=[],note='';
  try{if(c.src==='demo'){LV.recs=lvDemo();LV.raw=[];note=tL('예시 자료','Sample data');}
    else if(c.src==='hub'){try{await lvWriteCfg();}catch(e){}const DS=[hub,LVD].filter(Boolean);if(!DS.length)throw new Error(LV.dirRe?tL('아래 「수집 폴더 재연결」을 누르세요(브라우저 보안상 Liberaura를 새로 열면 한 번 허용이 필요합니다. 허용 창에서 「방문할 때마다 허용」을 선택하면 다음부터는 묻지 않습니다).','Press "Reconnect collection folder" below (for browser security, permission is needed once each time Liberaura is reopened; choose "Allow on every visit" to skip this next time).'):tL('읽을 폴더가 없습니다. 아래 「수집 폴더 선택」로 수집 스크립트가 있는 폴더를 선택하거나, 「팀 공유」에서 공유 폴더를 연결하세요.','No folder to read. Choose the folder that holds the collection script with "Choose collection folder" below, or connect a shared folder in Team sharing.'));let fh=null,dn='';for(const D of DS){fh=await D.getFileHandle(LVF).catch(()=>null);if(fh){dn=D.name;break;}}
      if(!fh)throw new Error(tL(`폴더에 「${LVF}」이(가) 없습니다. 수집 스크립트(1_지금_한번_받기)를 먼저 실행하세요.`,`The live flight file is not in the folder. Run the collection script first.`));LV.raw=[];
      const f=await fh.getFile(),o=JSON.parse((await f.text()).replace(/^\uFEFF/,''));rows=lvHubRows(o);note=tL(`${dn} 폴더 파일(수집 ${o.upd||new Date(f.lastModified).toLocaleTimeString()})`,`File in folder ${dn} (collected ${o.upd||new Date(f.lastModified).toLocaleTimeString()})`);}
    else if(c.src==='drive'){if(!/^https:\/\//.test(c.drv||''))throw new Error(tL('실시간 운항 파일 주소(https://…)를 아래에 입력하세요.','Enter the live flight file address (https://…) below.'));const o=await lvFetchJSON(c.drv+(/raw\.githubusercontent|github\.io/.test(c.drv)?(c.drv.includes('?')?'&':'?')+'t='+Math.floor(Date.now()/60000):''));if(o&&o.err&&!(o.src||[]).length)throw new Error(o.err);rows=lvHubRows(o);note=tL(`${/github/.test(c.drv)?'GitHub':'웹 주소'} 파일(수집 ${o.upd||'?'})`,`${/github/.test(c.drv)?'GitHub':'Web'} file (collected ${o.upd||'?'})`);
      try{const raw0=LV.raw.slice(),H=await lvHistRows();LV.raw=raw0;if(H.rows.length){const have=new Set(rows.map(r=>r.ap+'|'+r.io+'|'+(r.date||'')));rows=rows.concat(H.rows.filter(r=>!have.has(r.ap+'|'+r.io+'|'+(r.date||''))));note+=tL(` · 지난 편 실적 ${H.days}일`,` · Past-flight actuals: ${H.days} ${H.days===1?'day':'days'}`);}}catch(e){}}
    else if(c.src==='gas'){if(!/^https:\/\/script\.google(usercontent)?\.com\//.test(c.gas))throw new Error(tL('Google Apps Script 웹 앱 주소(https://script.google.com/macros/s/…/exec)를 입력하세요.','Enter the Google Apps Script web app address (https://script.google.com/macros/s/…/exec).'));LV.raw=[];
      for(const q of lvReqs()){try{const o=await lvFetchJSON(c.gas+(c.gas.includes('?')?'&':'?')+'path='+encodeURIComponent(q.path));if(o&&o.error)throw new Error(o.error);const it=lvItems(o)||[];LV.raw.push({name:q.name+' '+q.date.slice(5),n:it.length});if(!LV.diag&&it.length)LV.diag=it[0];rows=rows.concat(lvNorm({name:q.name,ap:q.ap,io:q.io,date:q.date,rows:it}));}catch(e){LV.raw.push({name:q.name+' '+q.date.slice(5),n:0,err:String(e.message||e)});}}
      note=tL('Google Apps Script 중계','Google Apps Script relay');}
    else if(c.src==='paste'){rows=LV.pasted||[];note=tL('붙여 넣은 표','Pasted table');}
    LV.rows=c.src==='demo'?[]:rows;
    if(c.src!=='demo'){const M=lvMatch(rows);LV.recs=M.recs;LV.miss=M.mz;try{opxFromLive();}catch(e){}note+=tL(` · 받은 ${rows.length}행 중 자사 편 ${M.hit}건 연결`,` · Rows received: ${rows.length} · Own flights matched: ${M.hit}`)+(M.miss?tL(` · 스케줄에 없는 자사 편 ${M.miss}건`,` · Own flights missing from schedule: ${M.miss}`):'');}
    LV.upd=Date.now();LV.msg=note;{const t1=dstr(dnum(today())-1),sr={};for(const k in LV.recs){const d=k.split('|')[1]||'';if(d>=t1)sr[k]=LV.recs[k];}DB.live.snap={upd:LV.upd,recs:sr,msg:note,miss:(LV.miss||[]).slice(0,400)};}dirty();try{lvSyncAuto();}catch(e){}}
  catch(e){LV.msg=tL('받지 못했습니다: ','Could not load data: ')+(e.message||e);}
  LV.busy=false;lvStatus();try{refresh();}catch(e){}if(curTab==='live')lvRender();if(!$('pTodo').hidden)renderTodo();else todoSoon();}
/* 3.146.6: 한국어로 만들어져 저장된 안내 글을 영어 화면에서 볼 때 — GPT B3.diff의 statusText가 다루지 않는 나머지(폴더 파일 · 지난 편 실적 · 중계 · 예시 · 그 밖의 오류) */
function lvNoteL(m){m=String(m||'');if(!m||tL('k','e')!=='e')return m;
  return m.replace(/^(.+?) 폴더 파일\(수집 /,'File in folder $1 (collected ').replace(/^(GitHub|웹 주소) 파일\(수집 /,(_,k)=>(k==='GitHub'?'GitHub':'Web')+' file (collected ').replace(/ · 지난 편 실적 (\d+)일/,' · Past-flight actuals: $1 day(s)').replace(/ · 받은 (\d+)행 중 자사 편 (\d+)건 연결/,' · Rows received: $1 · Own flights matched: $2').replace(/ · 스케줄에 없는 자사 편 (\d+)건/,' · Own flights missing from schedule: $1').replace(/Google Apps Script 중계/,'Google Apps Script relay').replace(/^붙여 넣은 표/,'Pasted table').replace(/^예시 자료/,'Sample data').replace(/ \(저장된 자료\)/,' (saved data)').replace(/^받지 못했습니다: 응답 (\d+)$/,'Could not load data (HTTP $1)').replace(/^받지 못했습니다: /,'Could not load data: ');}
function lvStatus(t){const el=$('lvChip');if(!el)return;const c=lvCfg();{const m=$('lvMode2');if(m)m.value=String(lvMode());}if(c.src==='off'||!lvMode()){el.hidden=true;return;}el.hidden=false;const n=Object.values(LV.recs).filter(o=>!FLO_ON||o.id.split('|')[1]===today()),dl=n.filter(o=>o.st==='CNL'||lvDelay(o)>=15).length;
  el.textContent=t||(LV.upd?tL(`실시간 ${new Date(LV.upd).toTimeString().slice(0,5)}${dl?' · 지연·결항 '+dl:''}${c.src==='demo'?' (예시)':''}`,`Live ${new Date(LV.upd).toTimeString().slice(0,5)}${dl?' · delayed/cancelled '+dl:''}${c.src==='demo'?' (sample)':''}`):tL('실시간 대기','Awaiting live data'));el.classList.toggle('warn',!!dl);el.title=lvNoteL(LV.msg);}
function lvDelay(o){if(!o)return 0;if(o.st==='CNL')return 0;const d=o.atd!=null&&o.std!=null?o.atd-o.std:o.etd!=null&&o.std!=null?o.etd-o.std:o.ata!=null&&o.sta!=null?o.ata-o.sta:o.eta!=null&&o.sta!=null?o.eta-o.sta:0;return d;}
function lvTimer(){clearInterval(LV.timer);const c=lvCfg();if(c.src==='off'||!c.auto)return;LV.timer=setInterval(()=>lvRefresh(),Math.max(1,+c.iv||15)*60000);}
/* ── 바차트 위 표시(표시 모드): 바 아래쪽 띠 = 실시간 시각, 꼬리표 = 지연 · 결항 ── */
function lvBarExtra(l,x1,w){if(lvMode()!==1)return '';const o=LV.recs[l.id];if(!o||(o.st!=='CNL'&&o.atd==null&&o.etd==null&&o.ata==null&&o.eta==null))return '';const T=lvTimes(l,o),cls=o.st==='CNL'?'lx':T.dd>=60?'l3':T.dd>=otpMin()?'l2':'l1';
  if(o.st==='CNL')return `<div class="lvs lx" style="left:${x1}px;width:${w}px" title="실시간: 결항"></div>`;const a=Math.max(0,px(T.dep)),b=Math.min(W,px(T.arr));return `<div class="lvs ${cls}" style="left:${a}px;width:${Math.max(3,b-a)}px" title="실시간: ${LVS[o.st]||''} ${T.dd?(T.dd>0?'+':'')+T.dd+'분':''}"></div>`;}
function lvBadge(l,w){if(!lvMode())return '';const o=LV.recs[l.id]||l.lv;if(!o||w<14)return '';const d=lvDelay(o);if(o.st==='CNL')return '<em class="lvb lx">결항</em>';if(o.st==='DIV')return '<em class="lvb l3">회항</em>';if(d>=otpMin()&&!lvView())return `<em class="lvb ${d>=60?'l3':'l2'}">+${d}</em>`;
  const t=l.tail&&o.reg&&o.reg!==l.tail?'<em class="lvb lr" title="실제 등록부호 '+esc(o.reg)+'">기재</em>':'';return t+(o.st==='ARR'||o.st==='DEP'?'<em class="lvb l1">✓</em>':'');}
/* ── 연결 영향: 같은 기재 다음 편의 예정 출발까지 최소 지상시간이 부족하면 예상 지연 ── */
function lvImpact(L){const out={},by={},C=DB.cfg.turn||{};L.forEach(l=>{if(l.tail&&l.tail!=='TRAY'&&!l.cnl)(by[l.tail]=by[l.tail]||[]).push(l);});
  for(const k in by){const a=by[k].sort((x,y)=>x.dep0-y.dep0),tt=tailById(k),wide=tt?isWide(tt.type):false;let prevArr=null,srcFn=null;
    for(const l of a){const o=LV.recs[l.id];if(o&&o.st==='CNL')continue;const T=o?lvTimes(l,o):null,hasDep=!!(o&&(o.atd!=null||o.etd!=null));let dep=hasDep?T.dep:l.dep0;
      if(prevArr!=null&&!hasDep){const min=wide?(C.w||60):isDom(l)?(C.nd||30):(C.ni||45),need=prevArr+min-l.dep0;if(need>0){dep=l.dep0+need;out[l.id]={by:srcFn||'앞 편',d:need};}}
      srcFn=dep>l.dep0+5?(hasDep?l.fn:srcFn):null;prevArr=o&&(o.ata!=null||o.eta!=null)?T.arr:dep+(l.arr0-l.dep0);}}
  return out;}
/* ── 화면 ── */
function lvRows(){const t=dnum(today()),now=Math.floor(Date.now()/60000),L=genLegs((t-1)*1440,(t+2)*1440).filter(l=>l.kind!=='F'),imp=lvImpact(L),rows=[];
  for(const l of L){const o=LV.recs[l.id],im=imp[l.id];if(!o&&!im)continue;const T=o?lvTimes(l,o):null,d=o?lvDelay(o):0;rows.push({l,o,T,d,im,rd:!!(o&&o.reg&&l.tail&&o.reg!==l.tail)});}
  rows.sort((a,b)=>a.l.dep0-b.l.dep0);return rows;}
function lvRender(){const c=lvCfg(),own=frOwn();$('lvSrc').value=c.src;$('lvIv').value=String(c.iv);$('lvAuto').checked=!!c.auto;$('lvMode').value=String(c.mode);$('lvCode').value=c.code;$('lvCode').placeholder=own;$('lvGas').value=c.gas;$('lvIcn').checked=!!c.icn;$('lvKacAuto').checked=!!c.kacAuto;$('lvKac').disabled=!!c.kacAuto;$('lvKac').value=c.kacAuto?lvKacAuto().join(','):c.kac;
  {const A=lvKacAuto();$('lvKacNote').textContent=(c.kacAuto?`스케줄에 있는 국내 공항 ${A.length}곳을 자동으로 받습니다${A.length?'':'(스케줄에 한국공항공사 관할 공항이 없음)'}. `:'')+(c.src==='hub'?(LV.cfgOk?'수집 폴더의 「수집설정.json」에 반영했습니다 — 다음 수집부터 이 공항을 받습니다.':'수집 폴더에 쓰기 허용이 없어 「수집설정.json」을 쓰지 못했습니다. 「수집 폴더 선택」에서 다시 선택하고 「파일 수정 허용」을 누르세요.'):'');}
  $('lvCodeWarn').hidden=!(c.code&&c.code!==own);$('lvCodeWarn').textContent=`스케줄 편명은 「${own}」인데 「${c.code}」 항공사 편과 편명 숫자로 맞추고 있습니다. 스케줄이 실제 ${c.code} 편이 아니면 번호가 우연히 같은 다른 편이 연결됩니다. 예시 스케줄에서는 이 칸을 비워 두세요.`;$('lvKacPath').value=c.kacPath;
  ['gas','hub','paste','drive'].forEach(k=>$('lvB-'+k).hidden=c.src!==k);$('lvDrv').value=c.drv||'';$('lvB-api').hidden=!(c.src==='gas'||c.src==='hub');
  const statusText=s=>s.replace(/^붙여 넣은 표/,'Pasted table')
    .replace(/^(GitHub|웹 주소) 파일\(수집 ([^)]+)\)/,(_,k,t)=>(k==='GitHub'?'GitHub':'Web')+' file (collected '+t+')')
    .replace(/^받지 못했습니다: 응답 (\d+)$/,'Could not load data (HTTP $1)')
    .replace(/ · 받은 (\d+)행 중 자사 편 (\d+)건 연결/,' · Rows received: $1 · Own flights matched: $2')
    .replace(/ · 스케줄에 없는 자사 편 (\d+)건/,' · Own flights missing from schedule: $1')
    .replace(/ \(저장된 자료\)$/,' (saved data)');
  const msg=LV.msg||'';
  $('lvMsg').textContent=c.src==='off'?tL('실시간 꺼짐','Live updates off'):
    (LV.upd?tL(`마지막 갱신 ${new Date(LV.upd).toLocaleString()} · `,`Last updated ${new Date(LV.upd).toLocaleString('en-GB')} · `):tL('아직 받지 않았습니다 · ','Not received yet · '))+
    tL(msg,lvNoteL(statusText(msg)))+(c.auto?tL(` · ${c.iv}분마다 자동 갱신`,` · auto-refresh every ${c.iv} min`):'');
  const R=lvRows(),F=LV.f,sh=R.filter(r=>F==='all'||(F==='dly'&&r.d>=otpMin())||(F==='cnl'&&r.o&&(r.o.st==='CNL'||r.o.st==='DIV'))||(F==='reg'&&r.rd)||(F==='imp'&&r.im)),withO=R.filter(r=>r.o),done=withO.filter(r=>(r.o.atd!=null||r.o.st==='DEP'||r.o.st==='ARR')&&!r.o.tqD),otp=done.length?done.filter(r=>r.d<otpMin()).length/done.length*100:null;
  const k=(t,v,cl)=>`<div class="kpi ${cl||''}"><b>${v}</b><span>${t}</span></div>`;
  $('lvK').innerHTML=k('실시간 자료가 연결된 편',withO.length+'편')+k(`출발 정시율(${otL()})`,otp==null?'–':Math.round(otp)+'% ('+done.length+'편)')+k(`지연 ${otpMin()}분 이상`,R.filter(r=>r.d>=otpMin()).length+'편',R.some(r=>r.d>=otpMin())?'caution':'')+k('결항 · 회항',R.filter(r=>r.o&&(r.o.st==='CNL'||r.o.st==='DIV')).length+'편',R.some(r=>r.o&&r.o.st==='CNL')?'bad':'')+k('기재 변경(등록부호 다름)',R.filter(r=>r.rd).length+'편')+k('연결 지연 예상',R.filter(r=>r.im).length+'편',R.some(r=>r.im)?'caution':'');
  const lt=(m,ap)=>m==null?'–':hm(m,sOff(ap,m)).replace(/^(\d\d)(\d\d)$/,'$1:$2'),dd=v=>v==null||Math.abs(v)<1?'':`<b class="${v>=otpMin()?'ngc':v<=-1?'okc':''}">${v>0?'+':'−'}${Math.abs(v)}분</b>`;
  $('lvTbl').innerHTML='<tr><th>편명</th><th>구간</th><th>출발일</th><th>계획 출발</th><th>실시간 출발</th><th>계획 도착</th><th>실시간 도착</th><th>상태</th><th>계획 기재</th><th>실제 등록부호</th><th>게이트</th><th>연결 영향</th><th>출처</th><th></th></tr>'+(sh.map(r=>{const l=r.l,o=r.o||{},T=r.T;return `<tr class="${o.st==='CNL'?'lvcnl':r.d>=otpMin()?'lvdl':''}"><td class="c mono">${esc(l.fn)}</td><td class="c mono">${l.from}–${l.to}</td><td class="c mono">${l.date.slice(5)}</td><td class="c mono">${lt(l.dep0,l.from)}</td><td class="c mono">${T?lt(T.dep,l.from)+(T.estD?'<small>(도착 기준 추정)</small>':o.atd!=null?'<small>실제</small>':o.etd!=null?'<small>예상</small>':''):'–'} ${T?dd(T.dd):''}${o.tqD?'<small class="ngc" title="날짜 없이 시각만 온 값을 계획과 가까운 날로 맞춤 — 6시간 이상 차이라 날짜를 확인하세요. 정시율에서는 제외">날짜 확인</small>':''}</td><td class="c mono">${lt(l.arr0,l.to)}</td><td class="c mono">${T?lt(T.arr,l.to)+(o.ata!=null?'<small>실제</small>':o.eta!=null?'<small>예상</small>':''):'–'} ${T?dd(T.da):''}${o.tqA?'<small class="ngc" title="날짜 없이 시각만 온 값을 계획과 가까운 날로 맞춤 — 6시간 이상 차이라 날짜를 확인하세요">날짜 확인</small>':''}</td><td class="c"><span class="lvst s${o.st||'N'}">${r.o?LVS[o.st]||'예정':'–'}</span></td><td class="c mono">${esc(l.tail||'–')}</td><td class="c mono ${r.rd?'ngc':''}">${esc(o.reg||'–')}</td><td class="c mono">${esc(o.gate||'')}</td><td class="c">${r.im?`<b class="ngc">+${r.im.d}분</b><small>${esc(r.im.by)} 영향</small>`:''}</td><td class="c"><small>${esc(o.src||'')}</small></td><td class="c nw"><button class="btn sm" data-lvgo="${esc(l.id)}">바차트</button>${r.o&&(Math.abs(r.d)>=5||o.st==='CNL')?` <button class="btn sm" data-lvap="${esc(l.id)}">계획에 반영</button>`:''}</td></tr>`;}).join('')||`<tr><td colspan="14" class="c">${c.src==='off'?'실시간 운항 정보를 끈 상태입니다.':'표시할 편이 없습니다. 위에서 받는 방법을 선택하고 「즉시 갱신」을 누르세요.'}</td></tr>`);
  {const want=(c.code||own).toUpperCase(),R0=LV.rows||[],mine=R0.filter(r=>r.fn.indexOf(want)===0),show=(mine.length?mine:R0).slice().sort((a,b)=>a.sch-b.sch).slice(0,60),hh=m=>m==null?'':String(Math.floor(((m%1440)+1440)%1440/60)).padStart(2,'0')+':'+String(((m%1440)+1440)%60).padStart(2,'0');
   $('lvPrevN').textContent=R0.length?`받은 ${R0.length}행 중 ${mine.length?`「${want}」 편 ${mine.length}행`:`「${want}」 편이 없어 전체`} — 앞 ${show.length}행(현지 시각)`:'';
   $('lvPrev').innerHTML=R0.length?'<tr><th>자료</th><th>편명</th><th>구분</th><th>상대 공항</th><th>계획</th><th>변경</th><th>현황</th><th>등록부호</th><th>게이트</th></tr>'+show.map(r=>`<tr><td><small>${esc(r.src)}</small></td><td class="c mono">${esc(r.fn)}</td><td class="c">${r.io==='D'?'출발':'도착'}</td><td class="c mono">${esc(r.ot)}</td><td class="c mono">${hh(r.sch)}</td><td class="c mono">${hh(r.est)}</td><td class="c">${esc(r.rm)}</td><td class="c mono">${esc(r.reg)}</td><td class="c mono">${esc(r.gate)}</td></tr>`).join(''):'';}
  lvDirUI();
  $('lvRaw').innerHTML=LV.raw.length?LV.raw.map(x=>`<span class="lvraw${x.err?' err':''}">${esc(x.name)}: ${x.err?esc(x.err):x.n+'행'}</span>`).join(''):'';
  $('lvDiag').textContent=LV.diag?(()=>{const keys=['fn','sch','est','act','rmk','reg','gate','ap'],nm={fn:'편명',sch:'계획 시각',est:'변경(예상) 시각',act:'실제 시각',rmk:'현황',reg:'등록부호',gate:'게이트',ap:'상대 공항'};return keys.map(k=>`${nm[k]} ← ${lvKey(LV.diag,k)||'(찾지 못함)'}`).join(' · ')+'\n첫 행 원자료: '+JSON.stringify(LV.diag).slice(0,600);})():'아직 받은 원자료가 없습니다.';
  try{lvSyncRender();}catch(e){}try{lvMissRender();}catch(e){}
  lvStatus();}
function lvApplyPlan(id){const l=genLegs((dnum(id.split('|')[1])-1)*1440,(dnum(id.split('|')[1])+2)*1440).find(x=>x.id===id),o=LV.recs[id];if(!l||!o)return;begin();if(o.st==='CNL')setI(l.id,{c:1});else{const T=lvTimes(l,o);if(T.dd)moveLegs(legs.some(x=>x.id===id)?legs:genLegs(l.dep-1440,l.dep+2880),[l.id],T.dep-l.dep,null);}end();dirty();refresh();lvRender();}
/* 붙여 넣기: 공항 누리집 운항 현황 표 · 엑셀(편명 · 계획 · 변경 · 현황 · 공항) */
function lvParsePaste(){const c=lvCfg(),txt=$('lvTxt').value,ap=($('lvPAp').value||'ICN').toUpperCase(),io=$('lvPIo').value,d=$('lvPD').value||today(),rows=tsvRows(txt).filter(r=>r.some(Boolean)),out=[];
  for(const r of rows){const fn=(r.find(x=>/^[A-Z0-9]{2}\s?\d{1,4}$/i.test(String(x).trim()))||'').toUpperCase().replace(/\s/g,'');if(!fn)continue;const ts=r.map(x=>String(x).trim()).filter(x=>/^\d{1,2}:\d{2}$/.test(x)),st=r.find(x=>lvSt(x))||'',apx=r.find(x=>/^[A-Z]{3}$/.test(String(x).trim())&&String(x).trim()!==ap)||'';
    if(!ts.length)continue;const H=s=>s.replace(':','').padStart(4,'0');out.push({flightId:fn,scheduleTime:H(ts[0]),changedTime:ts[1]?H(ts[1]):null,remark:st,airportCode:apx});}
  LV.pasted=lvNorm({name:'붙여 넣기',ap,io,date:d,rows:out});c.src='paste';$('lvPMsg').textContent=`${out.length}행을 읽었습니다.`;lvRefresh(true);}
/* 자동 수집 스크립트(PowerShell) · 중계 스크립트(Apps Script) 본문 */
const LVPS_T="# Liberaura 실시간 운항 자동 수집 (PowerShell)\n# 공공데이터포털에서 인천공항 · 한국공항공사(김포 · 김해 · 제주 등) 운항 현황을 받아\n# 이 폴더에 「실시간_운항.json」으로 저장합니다. Liberaura 「운항 → 실시간 운항 → 팀 공유 폴더」에서 이 폴더를 선택하면 읽습니다.\n# © ac-note.com\nparam([switch]$Show)\n$Key   = \"PUT_YOUR_SERVICE_KEY_HERE\"          # 공공데이터포털 일반 인증키\n$Out   = $PSScriptRoot      # 저장 폴더(이 스크립트가 있는 폴더). 팀 공유 폴더에 두면 팀 전체가 읽습니다.\n$KAC   = @(@@KAC@@)   # 한국공항공사 공항(필요 없으면 지움)\n$ICN   = $true              # 인천공항 받기\n$ErrorActionPreference = \"Continue\"\n[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12\n$log = @()\n# Liberaura가 이 폴더에 적어 둔 「수집설정.json」이 있으면 그 공항 목록을 씀(스케줄에서 자동으로 선택한 국내 공항)\n$kacFrom = \"스크립트 기본값\"\n$cf = Join-Path $Out \"수집설정.json\"\nif(Test-Path $cf){\n  try{\n    $cj = [IO.File]::ReadAllText($cf, [Text.Encoding]::UTF8) | ConvertFrom-Json\n    if($null -ne $cj.kac){ $KAC = @($cj.kac | Where-Object { $_ -match \"^[A-Z]{3}$\" }); $kacFrom = \"수집설정.json(Liberaura 설정)\" }\n  } catch { $kacFrom = \"수집설정.json을 읽지 못해 스크립트 기본값\" }\n}\n$log += (\"한국공항공사 공항: \" + $(if($KAC.Count){ $KAC -join \",\" } else { \"없음\" }) + \"  — \" + $kacFrom)\n\nfunction Get-Text($path){\n  $u = \"https://apis.data.go.kr\" + $path + \"&serviceKey=\" + $Key\n  for($try = 1; $try -le 3; $try++){   # 일시 오류(503 등)는 잠시 뒤 다시\n    try{\n      $r = Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 40\n      return [Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray())\n    } catch { if($try -ge 3){ throw } ; Start-Sleep -Seconds (3 * $try) }\n  }\n}\nfunction Find-Items($o){\n  if($null -eq $o){ return $null }\n  if($o -is [Array]){ if($o.Count -gt 0 -and $o[0] -is [PSCustomObject]){ return $o } ; return $null }\n  if($o -is [PSCustomObject]){\n    foreach($k in @(\"response\",\"body\",\"items\",\"item\",\"data\",\"list\")){ $p = $o.PSObject.Properties[$k]; if($p){ $r = Find-Items $p.Value; if($null -ne $r){ return $r } } }\n    # 항목 하나뿐인 경우(배열이 아닌 객체)\n    if($o.PSObject.Properties.Name | Where-Object { $_ -match \"flight|fln|flt\" }){ return @($o) }\n  }\n  return $null\n}\nfunction Get-All($name, $ap, $io, $date, $path, $rowsPer){\n  $all = @(); $err = $null; $page = 1\n  try{\n    while($true){\n      $txt = Get-Text ($path + \"&numOfRows=$rowsPer&pageNo=$page\")\n      if($txt.TrimStart().StartsWith(\"<\")){ $sx = ($txt -replace \"\\s+\",\" \"); $err = \"JSON이 아닌 응답: \" + $sx.Substring(0,[Math]::Min(220,$sx.Length)); break }\n      $o = $txt | ConvertFrom-Json\n      if($o.OpenAPI_ServiceResponse){ $h = $o.OpenAPI_ServiceResponse.cmmMsgHeader; $err = \"공공데이터포털 오류: \" + $h.errMsg + \" / \" + $h.returnAuthMsg + \" (\" + $h.returnReasonCode + \")\"; break }\n      $rc = $null; try { $rc = [string]$o.response.header.resultCode } catch {}\n      if($rc -and $rc -ne \"00\"){ $err = \"결과 코드 \" + $rc + \" \" + [string]$o.response.header.resultMsg; break }\n      $it = Find-Items $o\n      if($null -eq $it){ $it = @() }\n      $all += $it\n      $tc = 0; try { $tc = [int]$o.response.body.totalCount } catch {}\n      if($it.Count -lt $rowsPer -or ($tc -gt 0 -and $all.Count -ge $tc) -or $page -ge 10){ break }\n      $page++\n    }\n  } catch { $err = $_.Exception.Message }\n  $script:log += (\"{0} {1}: {2}\" -f $name, $date, $(if($err){\"오류 - \" + $err}else{\"$($all.Count)행\"}))\n  return [ordered]@{ name=$name; ap=$ap; io=$io; date=$date; rows=@($all); err=$err }\n}\n\n$now = Get-Date; $src = @()\n$days = @($now); if($now.Minute -lt 20){ $days += $now.AddDays(1) }   # 내일 편은 한 시간에 한 번\nif($ICN){ foreach($d in $days){ $ymd = $d.ToString(\"yyyyMMdd\"); $iso = $d.ToString(\"yyyy-MM-dd\")\n  $src += Get-All \"인천공항 출발\" \"ICN\" \"D\" $iso \"/B551177/statusOfAllFltDeOdp/getFltDeparturesDeOdp?searchDate=$ymd&searchdtCode=S&passengerOrCargo=P&type=json\" 1000\n  $src += Get-All \"인천공항 도착\" \"ICN\" \"A\" $iso \"/B551177/statusOfAllFltDeOdp/getFltArrivalsDeOdp?searchDate=$ymd&searchdtCode=S&passengerOrCargo=P&type=json\" 1000 } }\nforeach($ap in $KAC){ foreach($io in @(\"D\",\"A\")){ $t = $(if($io -eq \"D\"){\"O\"}else{\"I\"}); $nm = $(if($io -eq \"D\"){\"출발\"}else{\"도착\"})\n  $src += Get-All \"$ap $nm(한국공항공사)\" $ap $io $now.ToString(\"yyyy-MM-dd\") \"/B551178/flight-status/info?schAirCode=$ap&schIOType=$t&schStTime=0000&schEdTime=2359&type=json\" 100 } }   # 한국공항공사는 1회 100행까지(넘으면 오류)\n\n$json = [ordered]@{ upd=$now.ToString(\"yyyy-MM-dd HH:mm\"); by=\"Liberaura 실시간 수집\"; src=$src } | ConvertTo-Json -Depth 8 -Compress\n$tmp = Join-Path $Out \"실시간_운항.tmp\"; $dst = Join-Path $Out \"실시간_운항.json\"\n[IO.File]::WriteAllText($tmp, $json, (New-Object Text.UTF8Encoding $false))\nMove-Item -Force $tmp $dst\n# 구글 드라이브에도 업로드(「구글드라이브_주소.txt」 첫 줄: Apps Script 웹 앱 주소, 둘째 줄: TOKEN) — 받는 사람은 그 주소로 읽음\n$gf = Join-Path $Out \"구글드라이브_주소.txt\"\nif(Test-Path $gf){\n  $gl = @(Get-Content $gf -Encoding UTF8 | ForEach-Object { $_.Trim() } | Where-Object { $_ -and -not $_.StartsWith(\"#\") })\n  if($gl.Count -ge 2 -and $gl[0] -match \"^https://script\\.google\\.com/\"){\n    try{\n      $bytes = [Text.Encoding]::UTF8.GetBytes($json)\n      $r = Invoke-WebRequest -Uri ($gl[0] + \"?token=\" + [Uri]::EscapeDataString($gl[1])) -Method Post -Body $bytes -ContentType \"text/plain; charset=utf-8\" -UseBasicParsing -TimeoutSec 120\n      $rt = [Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray())\n      if($rt -match '\"ok\"\\s*:\\s*true'){ $log += \"구글 드라이브 업로드: 완료\" } else { $log += \"구글 드라이브 업로드: 실패 - \" + $rt.Substring(0,[Math]::Min(160,$rt.Length)) }\n    } catch { $log += \"구글 드라이브 업로드: 오류 - \" + $_.Exception.Message }\n  } else { $log += \"구글 드라이브 업로드: 꺼짐(구글드라이브_주소.txt에 주소 · TOKEN을 입력하면 올림)\" }\n}\n$sum = ($now.ToString(\"yyyy-MM-dd HH:mm\")) + \"  수집`r`n  \" + ($log -join \"`r`n  \")\n$lf = Join-Path $Out \"수집기록.txt\"\n$old = \"\"; if(Test-Path $lf){ $old = [IO.File]::ReadAllText($lf, [Text.Encoding]::UTF8); if($old.Length -gt 60000){ $old = $old.Substring(0,60000) } }\n[IO.File]::WriteAllText($lf, $sum + \"`r`n`r`n\" + $old, (New-Object Text.UTF8Encoding $true))\nif($Show){ Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.MessageBox]::Show($sum + \"`r`n`r`n저장: \" + $dst, \"Liberaura 실시간 수집\") | Out-Null }\n";
function lvPS(){return LVPS_T.replace('@@KAC@@',lvKacList().map(x=>'"'+x+'"').join(','));}
const LVSCH='schtasks /Create /SC MINUTE /MO 15 /TN "Liberaura 실시간 운항" /TR "powershell -NoProfile -ExecutionPolicy Bypass -File C:\\Liberaura\\skydesk_live.ps1" /F';
function lvGS(){return `// Liberaura 실시간 운항 중계 (Google Apps Script) — 공공데이터포털 API를 대신 불러 JSON으로 돌려줍니다.
// 1) KEY 에 공공데이터포털 「일반 인증키」를 넣고  2) 배포 → 새 배포 → 웹 앱(실행: 나, 액세스: 모든 사용자)  3) 웹 앱 주소를 Liberaura에 붙여 넣기
const KEY = 'PUT_YOUR_SERVICE_KEY_HERE';   // 공공데이터포털 일반 인증키
const ALLOW = /^\\/(B551177|B551178)\\//;          // 인천국제공항공사 · 한국공항공사 API만 허용
function doGet(e){
  const path = (e.parameter.path || '');
  if(!ALLOW.test(path)) return out({error:'허용되지 않은 경로'});
  const cache = CacheService.getScriptCache(), ck = Utilities.base64Encode(path).slice(0,240), hit = cache.get(ck);
  if(hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  const url = 'https://apis.data.go.kr' + path + (path.indexOf('?')<0?'?':'&') + 'serviceKey=' + encodeURIComponent(KEY);
  const res = UrlFetchApp.fetch(url, {muteHttpExceptions:true});
  const txt = res.getContentText();
  let body; try { body = JSON.parse(txt); } catch(err){ body = {error:'JSON이 아닌 응답(인증키 · 경로 확인)', code:res.getResponseCode(), text:txt.slice(0,300)}; }
  const s = JSON.stringify(body); if(s.length < 90000) cache.put(ck, s, 300);   // 5분 동안 같은 요청은 다시 부르지 않음(호출 한도 절약)
  return out(body);
}
function out(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
`;}
function liveInit(){lvCfg();if(FLO_ON)$('lvSrc').innerHTML=`<option value="flow">${tL('시연 실적(시각에 맞춰 계산)','Demo actuals (by the clock)')}</option><option value="off">${tL('끄기','Off')}</option>`;if(!FLO_ON&&DB.live.snap&&DB.live.snap.recs&&Date.now()-(DB.live.snap.upd||0)<3*3600e3){LV.recs=DB.live.snap.recs;LV.upd=DB.live.snap.upd;LV.msg=(DB.live.snap.msg||'')+tL(' (저장된 자료)',' (saved data)');}
  const S=(id,f)=>$(id).addEventListener('change',()=>{f($(id));dirty();lvTimer();lvStatus();try{refresh();}catch(e){}lvRender();});
  S('lvSrc',e=>{lvCfg().src=e.value;LV.recs={};LV.upd=0;LV.diag=null;if(e.value!=='off')lvRefresh(true);});S('lvIv',e=>lvCfg().iv=+e.value);S('lvAuto',e=>lvCfg().auto=e.checked?1:0);S('lvMode',e=>{lvCfg().mode=+e.value;$('lvMode2').value=e.value;});
  S('lvCode',e=>lvCfg().code=e.value.trim().toUpperCase());S('lvGas',e=>lvCfg().gas=e.value.trim());S('lvDrv',e=>{const c=lvCfg();c.drv=e.value.trim();lvCfg();lvRefresh(true);});S('lvIcn',e=>lvCfg().icn=e.checked?1:0);S('lvKac',e=>{lvCfg().kac=e.value.trim().toUpperCase();lvCfgLast='';lvWriteCfg().then(lvRender);});S('lvKacAuto',e=>{lvCfg().kacAuto=e.checked?1:0;lvCfgLast='';lvWriteCfg().then(lvRender);});S('lvKacPath',e=>lvCfg().kacPath=e.value.trim()||lvCfg().kacPath);
  for(const id of ['lvTbl','lvSyTbl','lvPosTbl']){const t=$(id);if(t)new MutationObserver(()=>tblCards(t)).observe(t,{childList:true,subtree:true});}   // 휴대폰에서 카드로
  for(const [id,q] of [['skpDoc','table.srt'],['kpDoc','table.srt'],['bdDoc','table.srt'],['cfgRtkBox','table'],['cfgOrgBox','table'],['rtkBody','table.rtkt'],['sf-emp','table'],['sf-pat','table'],['flTbl',''],['cxTbl',''],['patTbl',''],['trTbl','']]){const b=$(id);if(b)new MutationObserver(()=>q?b.querySelectorAll(q+':not(.tbcard)').forEach(t=>tblCards(t)):tblCards(b)).observe(b,{childList:true,subtree:true});}   // 3.171.0 보고서 · 설정 표도 휴대폰에서 카드로
  $('lvMode2').addEventListener('change',e=>{const c=lvCfg();c.mode=+e.target.value;if(c.mode&&c.src==='off')c.src='demo';dirty();if(c.mode&&!LV.upd)lvRefresh(true);else{lvStatus();refresh();}});
  $('lvDirPick').addEventListener('click',async()=>{try{const h=await window.showDirectoryPicker({mode:'readwrite',id:'skylive'});LVD=h;LV.dirRe=null;lvCfgLast='';try{await Store.set('lvDirH',h);}catch(e){}const c=lvCfg();c.src='hub';dirty();lvDirUI();lvRefresh(true);}catch(e){if(e&&e.name!=='AbortError')$('lvSMsg').textContent='폴더를 열지 못했습니다.';}});
  $('lvDirRe').addEventListener('click',async()=>{try{const h=LV.dirRe;if(!h||(await h.requestPermission({mode:'readwrite'}))!=='granted')throw 0;LVD=h;LV.dirRe=null;lvCfgLast='';lvDirUI();lvRefresh(true);}catch(e){$('lvSMsg').textContent='다시 연결하지 못했습니다. 「수집 폴더 선택」을 눌러 다시 선택하세요.';}});
  lvDirInit();
  $('lvDrvCopy').addEventListener('click',async()=>{const ok=await clip(lvDrvGS('',''));$('lvDrvMsg').textContent=ok===false?'복사할 수 없습니다.':'구글 드라이브 연결용 Apps Script를 복사했습니다. FOLDER_ID · TOKEN을 넣고 웹 앱으로 배포하세요.';});
  $('lvGo').addEventListener('click',()=>lvRefresh(true));$('lvPGo').addEventListener('click',lvParsePaste);
  $('lvFlt').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;LV.f=b.dataset.f;$('lvFlt').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));lvRender();});
  $('lvTbl').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.lvgo){gotoLeg(b.dataset.lvgo);}else if(b.dataset.lvap){const o=LV.recs[b.dataset.lvap];if(await ask(o&&o.st==='CNL'?'이 편을 결항으로 변경합니다. 진행하시겠습니까?':'실시간 출발 시각을 계획에 반영합니다(뒤 편 이동은 「바 이동」 설정을 따름). 진행하시겠습니까?'))lvApplyPlan(b.dataset.lvap);}});
  $('lvPsCopy').addEventListener('click',async()=>{const ok=await clip(lvPS());$('lvSMsg').textContent=ok===false?'복사할 수 없습니다.':'PowerShell 스크립트를 복사했습니다. 메모장에 붙여 넣고 맨 위 인증키를 넣은 뒤, 공유 폴더(또는 수집 폴더)에 「UTF-8(BOM)」으로 skydesk_live.ps1 이라고 저장하세요. 결과 파일은 스크립트가 있는 폴더에 저장됩니다.';});
  $('lvSchCopy').addEventListener('click',async()=>{const ok=await clip(LVSCH);$('lvSMsg').textContent=ok===false?'복사할 수 없습니다.':'작업 스케줄러 등록 명령을 복사했습니다. 스크립트 경로를 맞춘 뒤 명령 프롬프트에 붙여 넣어 실행하세요.';});
  $('lvGsCopy').addEventListener('click',async()=>{const ok=await clip(lvGS());$('lvGMsg').textContent=ok===false?'복사할 수 없습니다.':'Apps Script 코드를 복사했습니다. script.google.com 새 프로젝트에 붙여 넣으세요.';});
  $('lvSyD').addEventListener('change',()=>{LVSY.d=$('lvSyD').value;lvSyncRender();});
  $('lvSySw').addEventListener('change',()=>{lvCfg().swap=$('lvSySw').checked?1:0;dirty();lvSyncRender();});
  $('lvSyAuto').addEventListener('change',()=>{lvCfg().sync=$('lvSyAuto').checked?1:0;dirty();if(lvCfg().sync){lvSyncAuto();lvRender();}});
  $('lvSyAll').addEventListener('click',async()=>{const P=lvSyncPlan(LVSY.d);if(!P.chg.length)return;if(!await ask(`${LVSY.d} ${P.chg.length}편을 실시간 등록부호의 기재로 옮깁니다${P.sw.length?`(겹치는 미확인 편 ${P.sw.length}편은 원래 기재로 맞바꿈)`:''}. 진행하시겠습니까? (되돌리기 가능)`))return;lvSyncApply(P.all);$('lvSyMsg').textContent=`${P.chg.length}편을 실제 기재로 맞췄습니다${P.sw.length?` · 맞바꿈 ${P.sw.length}편`:''}.`;lvRender();});
  $('lvSync').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.lvgo)gotoLeg(b.dataset.lvgo);else if(b.dataset.sy1){const P=lvSyncPlan(LVSY.d),x=P.chg.find(q=>q.l.id===b.dataset.sy1);if(x){lvSyncApply([x].concat(P.sw.filter(q=>q.sw===x.l.fn&&q.to===x.l.tail)));$('lvSyMsg').textContent=`${x.l.fn}을(를) ${x.to}로 옮겼습니다.`;lvRender();}}});
  $('lvPD').value=today();lvStatus();lvTimer();if(lvCfg().src!=='off'&&lvMode())setTimeout(()=>lvRefresh(),2500);}
/* ── 실제 기재 동기화: 실시간 자료의 등록부호 → 그날 바차트 배정 ── */
const LVSY={d:''};
const lvRegN=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
function lvSyncPlan(d){const t=dnum(d),L=genLegs((t-1)*1440,(t+2)*1440).filter(l=>l.date===d&&l.kind!=='F'&&!l.cnl),tm={};DB.tails.forEach(x=>{tm[lvRegN(x.id)]=x.id;if(x.reg)tm[lvRegN(x.reg)]=x.id;});
  const chg=[],same=[],unk=[];let withReg=0;
  for(const l of L){const o=LV.recs[l.id];if(!o||!o.reg)continue;withReg++;const r=lvRegN(o.reg),tid=tm[r]||tm['HL'+r]||tm[r.replace(/^HL/,'')];if(!tid){unk.push({l,reg:o.reg});continue;}if(tid===l.tail)same.push(l);else chg.push({l,to:tid,o});}
  chg.sort((a,b)=>a.l.dep-b.l.dep);
  // 맞바꾸기: 실제 기재 쪽에서 시간이 겹치는 미확인 편은 옮겨 온 편의 원래 기재로(기재 교체 = 맞바꿈이 대부분)
  const sw=[];if(lvCfg().swap!==0){const conf=new Set(L.filter(l=>LV.recs[l.id]&&LV.recs[l.id].reg).map(l=>l.id)),used=new Set(chg.map(x=>x.l.id));
    for(const x of chg){const A=x.l.tail;if(!A||A==='TRAY')continue;for(const q of L)if(q.tail===x.to&&!used.has(q.id)&&!conf.has(q.id)&&q.dep<x.l.arr+30&&q.arr>x.l.dep-30){sw.push({l:q,to:A,sw:x.l.fn});used.add(q.id);}}}
  return {L,chg,same,unk,withReg,sw,all:chg.concat(sw)};}
function lvConf(L,ov){const by={};L.forEach(l=>{const t=(ov&&ov[l.id])||l.tail;if(!t||t==='TRAY')return;(by[t]=by[t]||[]).push(l);});const out=[];
  for(const t in by){const a=by[t].sort((x,y)=>x.dep-y.dep);for(let i=1;i<a.length;i++){const p=a[i-1],q=a[i];if(q.dep<p.arr)out.push({t,p,q,k:'시간 겹침',m:p.arr-q.dep});else if(p.to!==q.from)out.push({t,p,q,k:'공항 불연속'});}}
  return out.sort((x,y)=>x.q.dep-y.q.dep);}
function lvSyncApply(list){if(!list.length)return 0;begin();list.forEach(x=>setI(x.l.id,{t:x.to,t0:x.l.tail0||x.l.tail||undefined}));end();dirty();refresh();return list.length;}
function lvSyncRender(){const el=$('lvSyD');if(!el)return;const t=dnum(today()),ds=[t-1,t,t+1].map(dstr);if(!LVSY.d||ds.indexOf(LVSY.d)<0)LVSY.d=dstr(t);
  el.innerHTML=ds.map((d,i)=>`<option value="${d}">${d} (${['어제','오늘','내일'][i]})</option>`).join('');el.value=LVSY.d;$('lvSyAuto').checked=!!lvCfg().sync;$('lvSySw').checked=lvCfg().swap!==0;
  const P=lvSyncPlan(LVSY.d),ov={};P.all.forEach(x=>ov[x.l.id]=x.to);const c0=lvConf(P.L),c1=lvConf(P.L,ov),ed=myRole()!=='V';
  const k=(t2,v,cl)=>`<div class="kpi ${cl||''}"><b>${v}</b><span>${t2}</span></div>`;
  $('lvSyK').innerHTML=k('그날 편',P.L.length+'편')+k('실시간 등록부호가 온 편',P.withReg+'편')+k('계획과 기재가 다른 편',P.chg.length+'편'+(P.sw.length?` <small>+맞바꿈 ${P.sw.length}</small>`:''),P.chg.length?'caution':'')+k('기재 목록에 없는 등록부호',P.unk.length+'편',P.unk.length?'caution':'')+k('겹침 · 불연속 — 지금',c0.length+'건',c0.length?'bad':'')+k('맞춘 뒤 남는 겹침',c1.length+'건',c1.length?'caution':'');
  $('lvSyAll').disabled=!P.chg.length||!ed;$('lvSyAll').title=!ed?'담당 공항이 아니거나 조회 권한이어서 변경할 수 없습니다':!P.chg.length?'맞출 편이 없습니다(계획 기재와 실제 기재가 모두 같음)':'';const lt=(m,ap)=>hm(m,sOff(ap,m)).replace(/^(\d\d)(\d\d)$/,'$1:$2');
  $('lvSyTbl').innerHTML=P.chg.length||P.unk.length?'<tr><th>편명</th><th>구간</th><th>계획 출발(현지)</th><th>계획 기재</th><th></th><th>실제 기재</th><th>기종</th><th></th></tr>'+P.chg.map(x=>{const a=x.l.tail&&tailById(x.l.tail),bt=tailById(x.to);return `<tr><td class="c mono">${esc(x.l.fn)}</td><td class="c mono">${x.l.from}–${x.l.to}</td><td class="c mono">${lt(x.l.dep,x.l.from)}</td><td class="c mono">${esc(x.l.tail&&x.l.tail!=='TRAY'?x.l.tail:'미배정')}</td><td class="c">→</td><td class="c mono"><b>${esc(x.to)}</b></td><td class="c">${a&&bt&&a.type!==bt.type?`<b class="ngc">${esc(TYPES[a.type].name)} → ${esc(TYPES[bt.type].name)}</b>`:esc(bt?TYPES[bt.type].name:'')}</td><td class="c nw"><button class="btn sm" data-sy1="${esc(x.l.id)}" ${ed?'':'disabled'}>맞추기</button> <button class="btn sm" data-lvgo="${esc(x.l.id)}">바차트</button></td></tr>`;}).join('')+P.sw.map(x=>`<tr class="lvsw"><td class="c mono">${esc(x.l.fn)}</td><td class="c mono">${x.l.from}–${x.l.to}</td><td class="c mono">${lt(x.l.dep,x.l.from)}</td><td class="c mono">${esc(x.l.tail)}</td><td class="c">⇄</td><td class="c mono">${esc(x.to)}</td><td class="c" colspan="2"><small>${esc(x.sw)}과 맞바꿈(실시간 미확인 편)</small></td></tr>`).join('')+P.unk.map(x=>`<tr class="lvdl"><td class="c mono">${esc(x.l.fn)}</td><td class="c mono">${x.l.from}–${x.l.to}</td><td class="c mono">${lt(x.l.dep,x.l.from)}</td><td class="c mono">${esc(x.l.tail||'–')}</td><td class="c">?</td><td class="c mono">${esc(x.reg)}</td><td class="c" colspan="2"><small>기재 목록에 없는 등록부호 — 「설정 → 기재」에 추가하면 맞출 수 있습니다</small></td></tr>`).join(''):`<tr><td class="c">${P.withReg?'모든 편이 실제 기재와 같습니다.':'이 날짜에 등록부호가 온 실시간 자료가 아직 없습니다.'}</td></tr>`;
  const cf=c1.slice(0,12);$('lvSyCf').innerHTML=cf.length?`<h4 class="lvsyh">맞춘 뒤 남는 겹침 · 불연속 ${c1.length}건${c1.length>cf.length?' (앞 12건)':''}</h4><div class="tscroll"><table class="slt">`+'<tr><th>기재</th><th>구분</th><th>앞 편</th><th>뒤 편</th><th>내용</th><th></th></tr>'+cf.map(x=>`<tr><td class="c mono">${esc(x.t)}</td><td class="c"><b class="${x.k==='시간 겹침'?'ngc':''}">${x.k}</b></td><td class="c mono">${esc(x.p.fn)} ${x.p.from}–${x.p.to} ${lt(x.p.arr,x.p.to)} 도착${LV.recs[x.p.id]&&LV.recs[x.p.id].reg?' ✓':''}</td><td class="c mono">${esc(x.q.fn)} ${x.q.from}–${x.q.to} ${lt(x.q.dep,x.q.from)} 출발${LV.recs[x.q.id]&&LV.recs[x.q.id].reg?' ✓':''}</td><td class="c">${x.m?Math.round(x.m)+'분 겹침':x.p.to+' 도착 → '+x.q.from+' 출발'}</td><td class="c"><button class="btn sm" data-lvgo="${esc(x.q.id)}">바차트</button></td></tr>`).join('')+'</table></div><p class="msg">✓ = 실시간 등록부호로 확인된 편. ✓가 없는 편은 아직 계획 기재이므로, 실제 운항 기재가 확인되면 다시 맞추거나 바차트에서 옮겨 주세요.</p>':(P.withReg?'<p class="msg">맞춘 뒤 남는 겹침 · 불연속이 없습니다.</p>':'');}
function lvSyncAuto(){const c=lvCfg();if(!c.sync)return;const P=lvSyncPlan(today()),now=Math.floor(Date.now()/60000),ok=new Set(P.chg.filter(x=>x.l.dep<=now+180).map(x=>x.l.fn+'|'+x.l.tail)),list=P.chg.filter(x=>x.l.dep<=now+180).concat(P.sw.filter(q=>[...ok].some(k=>k===q.sw+'|'+q.to)));if(list.length){const n=lvSyncApply(list);try{noticeMsg(`실제 기재로 ${n}편을 자동으로 맞췄습니다(되돌리기 가능).`);}catch(e){}}}
function liveOpen(){lvRender();}

/* 3.29.4 스케줄에 없는 자사 편: 실시간 수집(인천공항 · 한국공항공사)에 자사 편명으로 왔는데 스케줄(시즌 · 부정기)에 맞는 편이 없는 것.
   신규 취항 · 운항 재개 · 시각 변경 · 부정기를 놓치지 않게 노선별로 모아 보여 주고, 「스케줄에 추가」로 편 추가 칸에 채워 줌 */
function lvMissGroups(){const M=LV.miss||((DB.live&&DB.live.snap&&DB.live.snap.miss)||[]),G={};
  for(const r of M){const fr=r.io==='D'?r.ap:r.ot,to=r.io==='D'?r.ot:r.ap,k=r.n+'|'+fr+'|'+to,g=G[k]||(G[k]={n:r.n,fn:r.fn,fr,to,ds:{},dep:{},arr:{},ty:{},chg:r.n>=9000});
    const d=dstr(Math.floor(r.sch/1440)),t0=hm(r.sch,0),t=t0.slice(0,2)+':'+t0.slice(2);g.ds[d]=1;(r.io==='D'?g.dep:g.arr)[t]=1;if(r.ty)g.ty[r.ty]=1;}
  return Object.values(G).map(g=>Object.assign(g,{dl:Object.keys(g.ds).sort()})).sort((a,b)=>(a.chg-b.chg)||a.dl[0].localeCompare(b.dl[0])||a.n-b.n);}
function lvMissRender(){const el=$('lvMiss');if(!el)return;const G=lvMissGroups(),own=frOwn();el.hidden=!G.length||lvCfg().src==='demo';if(el.hidden){el.innerHTML='';return;}
  const nm=c=>DB.stn[c]?DB.stn[c].n:(APT[c]?APT[c][0]:'스케줄에 없는 공항'),rg=G.filter(g=>!g.chg).length;
  el.innerHTML=`<h3>스케줄에 없는 자사 편 <small class="msg">실시간 수집에 ${esc(own)} 편명으로 왔지만 시즌 스케줄 · 부정기에 맞는 편이 없음 — 신규 취항 · 운항 재개 · 시각 변경이면 스케줄에 넣어야 운송(정시율 · 지점 현황) · 영업(예약 입력) · 기획(노선망 · 슬롯) 화면에 함께 표시됩니다</small></h3>
  <p class="msg">정기 편으로 보이는 노선 ${rg}개${G.length-rg?` · 9000번대(보통 부정기 · 임시) ${G.length-rg}개`:''}. 수집하는 공항(국내 공항) 쪽 시각만 있으므로 반대쪽 시각 · 운항 요일은 확인해서 입력해 주세요. 9000번대 편은 「스케줄 · 시즌 → 부정기 · 전세」에 입력합니다.</p>
  <div class="tscroll"><table class="slt lvmt"><tr><th>편명</th><th>구간</th><th>본 날짜</th><th>시각(국내 공항 · 현지)</th><th>기종</th><th>구분</th><th></th></tr>${G.map((g,i)=>`<tr><td class="c mono">${esc(g.fn)}</td><td class="l"><span class="mono">${esc(g.fr)}–${esc(g.to)}</span> <small>${esc(nm(isKR(g.fr)?g.to:g.fr))}</small></td><td class="c mono">${g.dl.map(d=>d.slice(5)).join(' · ')}</td><td class="c mono">${Object.keys(g.dep).length?'출발 '+Object.keys(g.dep).sort().join(' / '):''}${Object.keys(g.arr).length?(Object.keys(g.dep).length?' · ':'')+'도착 '+Object.keys(g.arr).sort().join(' / '):''}</td><td class="c mono">${esc(Object.keys(g.ty).join(' · ')||'–')}</td><td class="c">${g.chg?'<span class="tg">부정기 추정</span>':'<span class="tg ok">정기 추정</span>'}</td><td class="c"><button class="btn sm${g.chg?'':' pri'}" data-lvmadd="${i}" ${canEditSched()?'':'disabled'}>${g.chg?'부정기 등록':'스케줄에 추가'}</button></td></tr>`).join('')}</table></div>`;
  el.querySelectorAll('[data-lvmadd]').forEach(b=>b.onclick=()=>lvMissAdd(G[+b.dataset.lvmadd]));}
function canEditSched(){try{return typeof canPage!=='function'||canPage('sched');}catch(e){return true;}}
function lvMissAdd(g){if(!g)return;const own=frOwn();
  [g.fr,g.to].forEach(c=>{if(!DB.stn[c]&&APT[c]){DB.stn[c]={n:APT[c][0],z:APT[c][1],kr:APT[c][2]};dirty();}});
  if(g.chg){go('sched');setTimeout(()=>{const f=$('cxForm');if(f)f.scrollIntoView({block:'start'});noticeMsg(`${g.fn} ${g.fr}–${g.to}: 부정기 · 전세 칸에 날짜(${g.dl.map(d=>d.slice(5)).join(', ')})와 시각을 넣어 등록하세요.`);},200);return;}
  go('sched');setTimeout(()=>{try{fillPickers();}catch(e){}
    const d0=g.dl[0],sn=(DB.seasons.find(s=>d0>=s.from&&d0<=s.to)||{}).id;if(sn&&$('snSel')){$('snSel').value=sn;$('snSel').dispatchEvent(new Event('change'));}
    editPid=null;$('pEditing').textContent='';$('pFn').value=own+g.n;$('pFr').value=g.fr;$('pTo').value=g.to;
    const dp=Object.keys(g.dep).sort()[0],ar=Object.keys(g.arr).sort()[0];$('pDep').value=dp||'';$('pArr').value=ar||'';$('pEf').value=d0;$('pEt').value='';
    setDow(g.dl.map(d=>String(isoDow(dnum(d)))).join(''));
    const m=$('pMsg');if(m)m.textContent=`실시간 수집에서 가져옴(본 날짜 ${g.dl.map(d=>d.slice(5)).join(', ')}) — ${dp?'도착':'출발'} 시각과 운항 요일을 확인한 뒤 「저장」을 누르세요. 복편이 있으면 「복편도 함께 등록」을 쓰세요.`;
    $('pFn').scrollIntoView({block:'center'});(dp?$('pArr'):$('pDep')).focus();},250);}
window.__lv={LV,lvCfg,lvRefresh,lvNoteL};   // 시험용 손잡이(3.146.6)
