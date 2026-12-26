/* ═════════ 운송(빌드 3.27.0): 편별 운항 실적 · 기간 집계 · 지점 보고 ═════════
   opx[편 id] = 직접 입력한 값 {atd(실제 출발, UTC 분) · md · sc(셀프 체크인 인원) · st}
   opd[날짜]  = 실시간 자료에서 자동으로 쌓은 값(opxFromLive). 둘 다 팀 공유 대상(PLN) */
/* 예시값용 난수: core의 hash는 끝 글자만 다른 문자열끼리 값이 비슷하게 나오므로 한 번 더 섞음 */
function trH(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return (h>>>0)/4294967296;}
function opxRec(id){plnInit();const r=DB.opx[id];return r&&!r.del?r:null;}   // 직접 입력한 값(편마다)
function opxPut(id,o){const r=Object.assign({},opxRec(id)||{},o);for(const k in r)if(r[k]==null)delete r[k];delete r.del;planSave('opx',id,r);}
/* 실시간에서 쌓은 값(opd[날짜] = {v:{'편명|출발지':[출발 지연 분, 도착 지연 분, C 결항 · D 회항]}}): 편마다 기록하면 팀 공유 파일이 커지므로 날짜마다 한 기록 */
function opxAuto(l){plnInit();if(FLO_ON)return floAuto(l);const r=DB.opd[l.date],a=r&&!r.del&&r.v?r.v[l.fn+'|'+l.from]:null;return a?{atd:a[0]!=null?l.dep0+a[0]:null,ata:a[1]!=null?l.arr0+a[1]:null,st:a[2]==='C'?'CNL':a[2]==='D'?'DIV':''}:null;}
/* 한 편의 실적: 쌓은 값 위에 직접 입력한 값(출발 시각 · 셀프 체크인 · 결항)을 덮음 */
function opxOf(l){const m=opxRec(l.id),a=opxAuto(l);if(!m&&!a)return null;const o=Object.assign({atd:null,ata:null,st:''},a||{});if(m){if(m.atd!=null){o.atd=m.atd;o.md=1;}if(m.ata!=null)o.ata=m.ata;if(m.sc!=null)o.sc=m.sc;if(m.st)o.st=m.st;}return o;}
function opdMerge(byDate){let n=0;plnInit();for(const d in byDate){const r=DB.opd[d],v=Object.assign({},r&&!r.del&&r.v?r.v:{});let ch=false;for(const k in byDate[d]){const a=byDate[d][k],b=v[k];if(!b||b[0]!==a[0]||b[1]!==a[1]||(b[2]||'')!==(a[2]||'')){v[k]=a;ch=true;}}if(ch){planSave('opd',d,{v});n++;}}return n;}
function opxFromLive(){if(typeof LV==='undefined')return 0;const ids=Object.keys(LV.recs);if(!ids.length)return 0;let lo=1e9,hi=-1e9;for(const id of ids){const n=dnum(id.split('|')[1]);if(n<lo)lo=n;if(n>hi)hi=n;}
  const L={};genLegs((lo-1)*1440,(hi+2)*1440).forEach(l=>{L[l.id]=l;});const B={};
  for(const id of ids){const o=LV.recs[id],l=L[id];if(!l)continue;const pv=opxAuto(l),dd=o.atd!=null&&!o.tqD?Math.round(o.atd-l.dep0):pv&&pv.atd!=null?pv.atd-l.dep0:null,da=o.ata!=null&&!o.tqA?Math.round(o.ata-l.arr0):pv&&pv.ata!=null?pv.ata-l.arr0:null,st=o.st==='CNL'?'C':o.st==='DIV'?'D':'';   // 「날짜 확인」 시각은 쌓지 않음
    if(dd==null&&da==null&&!st)continue;(B[l.date]=B[l.date]||{})[l.fn+'|'+l.from]=st?[dd,da,st]:[dd,da];}
  return opdMerge(B);}
/* 실시간 자료가 없는 편: 쌓아 둔 기록을 실시간 기록 모양으로(지점 현황 표시용) */
function opxLv(l){const r=opxOf(l);if(!r||(r.atd==null&&r.ata==null&&!r.st))return null;
  return {id:l.id,src:'기록',hist:1,std:l.dep0,sta:l.arr0,atd:r.atd!=null?r.atd:null,ata:r.ata!=null?r.ata:null,etd:null,eta:null,st:r.st||(r.ata!=null?'ARR':r.atd!=null?'DEP':''),stD:r.st||(r.atd!=null?'DEP':''),stA:r.st||(r.ata!=null?'ARR':''),acD:0,acA:0};}
/* 보고 · 지점 화면이 같은 값을 쓰는 한 편의 실적(4차 검수 S4-01 · S4-02, 3.28.2)
   출발 · 도착 시각: 직접 입력한 값 > 실시간(「날짜 확인」 아님) > 쌓아 둔 값. 결항 · 회항도 직접 입력한 값이 먼저.
   실시간 시각이 「날짜 확인」인데 대신 쓸 값이 없으면 시각은 남기되 qD · qA 표시 → 정시율 · 지연 코드 대상에서 뺌 */
function opxPick(l,lv){if(!lv)return opxLv(l);const m=opxRec(l.id),a=opxAuto(l),o=Object.assign({},lv);o.qD=0;o.qA=0;
  if(m&&m.atd!=null){o.atd=m.atd;o.acD=0;o.md=1;}else if(o.atd!=null&&o.tqD){if(a&&a.atd!=null){o.atd=a.atd;o.acD=0;}else o.qD=1;}else if(o.atd==null&&a&&a.atd!=null)o.atd=a.atd;
  if(m&&m.ata!=null){o.ata=m.ata;o.acA=0;}else if(o.ata!=null&&o.tqA){if(a&&a.ata!=null){o.ata=a.ata;o.acA=0;}else o.qA=1;}else if(o.ata==null&&a&&a.ata!=null)o.ata=a.ata;
  if(m&&m.st)o.st=m.st;return o;}
/* 예시 실적(예시값 표시가 켜져 있고 그 지점 · 기간에 실제 기록이 하나도 없을 때만): 편마다 늘 같은 값 */
function opxSmp(l){const now=Date.now()/60000;if(l.dep>now)return null;const h=k=>trH(k+'ox'+l.id),r=h('a'),pick=(a,k)=>a[Math.min(a.length-1,Math.floor(h(k)*a.length))];
  if(r>=.996)return {st:'CNL',smp:1,dc:[]};let d,dc=[];
  if(r<.86)d=Math.round(-6+h('b')*10);
  else if(r<.90){d=Math.round(6+h('b')*7);dc=[[h('c')<.25?pick(['15','18','32','33','35','37'],'d'):pick(['93','81','89'],'d'),d]];}
  else if(r<.965){d=Math.round(15+h('b')*25);const q=h('c');dc=[[q<.36?pick(['71','72','75','84'],'d'):q<.72?'93':q<.80?pick(['15','18','32','33','34','39'],'d'):q<.90?pick(['41','43'],'d'):pick(['81','89','87'],'d'),d]];}
  else{d=Math.round(40+h('b')*70);const q=h('c');dc=[[q<.4?pick(['71','72','76'],'d'):q<.75?'93':pick(['41','43','46'],'d'),d]];}
  const ata=l.arr+d+Math.round((h('e')-.5)*10);return {atd:l.dep+d,ata:ata<=now?ata:null,smp:1,dc};}

/* ── 성과 · 보고 기준(지점 설정 stc|skp, 모든 지점 공통) ── */
const SKP0={ot:15,dc:15,th:5,codes:'11-19,31-39',tg:98,w:{otp:40,mbr:20,self:20,anc:20},b:{otp:[99,98,97,95],mbr:[0.5,1,2,3],self:[70,60,50,40],anc:[10,5,0,-5]}};
const SKPN={otp:['지상 원인 정시율','%',1],mbr:['수하물 사고율','건 / 1,000명',0],self:['셀프 체크인 비율','%',1],anc:['부대수입 증감','%',1]};
function skpCfg(){const r=stRec('stc','skp'),c=JSON.parse(JSON.stringify(SKP0)),v=r&&r.v;if(v){const mn=x=>Math.max(1,Math.min(60,Math.round(+x)||15));if(v.ot!=null)c.ot=mn(v.ot);if(v.dc!=null)c.dc=mn(v.dc);if(v.th!=null)c.th=+v.th||0;if(v.codes)c.codes=String(v.codes);if(v.tg!=null)c.tg=+v.tg;for(const k in c.w){if(v.w&&v.w[k]!=null)c.w[k]=+v.w[k]||0;if(v.b&&Array.isArray(v.b[k])&&v.b[k].length===4)c.b[k]=v.b[k].map(Number);}}return c;}
/* 정시 기준(지연 몇 분 미만이면 정시) · 지연 코드 입력 대상(지연 몇 분 이상) — 설정 → 운송(3.28.0). 화면 전체가 같은 값을 쓰도록 자료 버전마다 한 번만 읽음 */
function otCfg(){const v=dbVer(),c=otCfg.c;if(c&&c.v===v)return c;let ot=15,dc=15;try{const k=skpCfg();ot=k.ot;dc=k.dc;}catch(e){}return otCfg.c={v,ot,dc};}
function otpMin(){return otCfg().ot;}function dcMin(){return otCfg().dc;}function otL(){return 'D'+otpMin();}
function trRespSet(C){const S=new Set();String((C||skpCfg()).codes||'').split(/[,\s]+/).forEach(t=>{const m=/^(\d{1,2})(?:\s*[-~]\s*(\d{1,2}))?$/.exec(t.trim());if(!m)return;const a=+m[1],b=m[2]!=null?+m[2]:a;for(let i=Math.min(a,b);i<=Math.max(a,b);i++)S.add(pad(i));});return S;}
const SKPG=['S','A','B','C','D'],SKPP={S:100,A:90,B:80,C:70,D:60};
function skpGrade(k,v,C){if(v==null||!isFinite(v))return '';const b=(C||skpCfg()).b[k],up=SKPN[k][2];for(let i=0;i<4;i++)if(up?v>=b[i]:v<=b[i])return SKPG[i];return 'D';}
function skpScore(M,C){C=C||skpCfg();let s=0,w=0;const g={};for(const k in SKPN){g[k]=skpGrade(k,M[k],C);if(g[k]&&C.w[k]>0){s+=SKPP[g[k]]*C.w[k];w+=C.w[k];}}const sc=w?s/w:null;return {g,sc,all:sc==null?'':sc>=95?'S':sc>=85?'A':sc>=75?'B':sc>=65?'C':'D',w};}

/* ── 기간: W 주(월 ~ 일) · M 월 · Q 분기 · H 반기 ── */
const trIsoWeek=n=>{const t=n-(isoDow(n)-1)+3,y=+dstr(t).slice(0,4);return {y,w:Math.floor((t-dnum(y+'-01-01'))/7)+1};};
function trPeriod(k,d){const n=dnum(d);if(k==='D')return {k,a:n,b:n,pa:n-1,pb:n-1,na:n+1,nb:n+1,lab:dstr(n),sub:DOWK[isoDow(n)],nm:'일일',pv:'전일',nx:'내일'};   /* 3.143.1 일일 보고 */
  if(k==='W'){const a=n-(isoDow(n)-1),w=trIsoWeek(n);return {k,a,b:a+6,pa:a-7,pb:a-1,na:a+7,nb:a+13,lab:`${dstr(a)} ~ ${dstr(a+6).slice(5)}`,sub:w.w+'주',nm:'주간',pv:'지난주',nx:'다음 주'};}
  const y=+d.slice(0,4),m=+d.slice(5,7),len=k==='M'?1:k==='Q'?3:6,m0=Math.floor((m-1)/len)*len+1,first=(yy,mm)=>{while(mm>12){mm-=12;yy++;}while(mm<1){mm+=12;yy--;}return dnum(yy+'-'+pad(mm)+'-01');};
  const a=first(y,m0),b=first(y,m0+len)-1;
  return {k,a,b,pa:first(y,m0-len),pb:a-1,na:b+1,nb:first(y,m0+2*len)-1,lab:k==='M'?`${y}년 ${m0}월`:k==='Q'?`${y}년 ${Math.floor((m0-1)/3)+1}분기`:tL(`${y}년 ${m0===1?'상':'하'}반기`,`H${m0===1?1:2} ${y}`),sub:`${dstr(a).slice(5)} ~ ${dstr(b).slice(5)}`,nm:k==='M'?'월간':k==='Q'?'분기':'반기',pv:k==='M'?'지난달':k==='Q'?'지난 분기':'지난 반기',nx:k==='M'?'다음 달':k==='Q'?'다음 분기':'다음 반기'};}

/* ── 집계: 지점의 현지 날짜 a ~ b(날짜 번호)에 출발 · 도착한 편(페리 제외) ── */
const TRC={k:'',L:null};
function trLegs(a,b){const k=a+'|'+b+'|'+dbVer();if(TRC.k!==k){TRC.k=k;TRC.L=genLegs((a-2)*1440,(b+2)*1440).filter(l=>l.kind!=='F');}return TRC.L;}
function trEv(a,b,stf){const M={},put=(st,e)=>{(M[st]=M[st]||[]).push(e);},ld=(st,t)=>Math.floor((t+sOff(st,t))/1440);
  for(const l of trLegs(a,b)){if(!stf||l.from===stf){const d=ld(l.from,l.dep);if(d>=a&&d<=b)put(l.from,{k:'D',l,d});}if(!stf||l.to===stf){const d=ld(l.to,l.arr);if(d>=a&&d<=b)put(l.to,{k:'A',l,d});}}return M;}
const TR_FX={KRW:1,JPY:.11,USD:.00072,EUR:.00066,CNY:.0051,TWD:.023,HKD:.0056,MOP:.0058,THB:.025,VND:18,PHP:.042,SGD:.00096,MYR:.0032,IDR:11.5,AUD:.0011,CZK:.017,MNT:2.5,GBP:.00057,KZT:.36,UZS:9};
const trRound=(v,cu)=>{const s={KRW:1000,JPY:100,VND:10000,IDR:10000,MNT:1000,UZS:10000,KZT:100}[cu]||1;return Math.round(v/s)*s;};
function dsrSmp(st,d,pax,cu){const f=TR_FX[cu]||TR_FX.USD,h=k=>trH(k+'ds'+st+'|'+d),mk=(rate,unit,k)=>{const c=Math.round(pax*rate*(.6+h(k)*.8));return [c,trRound(c*unit*f*(.85+h(k+'a')*.3),cu)];};return {tk:mk(.004,180000,'t'),bg:mk(.03,55000,'b'),an:mk(.02,22000,'a')};}
function trSum(st,ev,a,b){const now=Date.now()/60000,C=skpCfg(),RS=trRespSet(C),th=+C.th||0,lvReal=typeof LV!=='undefined'&&lvCfg().src!=='demo'?LV.recs:{};ev=ev||[];
  let real=false;for(const e of ev)if(opxOf(e.l)||stRec('sop',e.l.id)||lvReal[e.l.id]){real=true;break;}
  const useS=!!DB.ui.sample&&!real;
  const OT=otpMin(),DCM=dcMin(),S={st,a,b,dep:0,arr:0,plan:0,cnl:0,known:0,on15:0,lateG:0,need:0,seats:0,pax:0,nP:0,nF:0,brd:0,paxA:0,ns:0,gs:0,nsB:0,sc:0,scB:0,scN:0,dmin:0,cause:{},late:[],rows:[],cnlDep:[],day:{},smp:{ops:0,pax:0,dsr:0,irr:0}};
  const day=d=>S.day[d]=S.day[d]||{dep:0,arr:0,cnl:0,known:0,on15:0,lateG:0,seats:0,pax:0};
  for(const e of ev){const l=e.l,t=e.k==='D'?l.dep:l.arr,D=day(e.d),o=opxPick(l,lvReal[l.id]),sx=useS?opxSmp(l):null;
    if(l.cnl||(o&&o.st==='CNL')||(sx&&sx.st==='CNL')){S.cnl++;if(e.k==="D")S.cnlDep.push(l);D.cnl++;if(sx)S.smp.ops=1;continue;}
    if(t>now){S.plan++;continue;}
    const p=stPax(l)||{};if(p.smp&&(p.b!=null||p.f!=null))S.smp.pax=1;
    if(e.k==='A'){S.arr++;D.arr++;const v=p.f!=null?p.f:p.b;if(v!=null)S.paxA+=v;continue;}
    S.dep++;D.dep++;const seats=seatsOf(l),v=p.f!=null?p.f:p.b;
    if(v!=null){S.pax+=v;S.seats+=seats;S.nP++;D.pax+=v;D.seats+=seats;}
    if(p.f!=null){S.nF++;S.brd+=p.f;if(p.b!=null&&p.ns!=null){S.ns+=p.ns;S.gs+=p.gs||0;S.nsB+=p.b;}}
    const atd=o&&o.atd!=null&&!o.qD?o.atd:sx&&sx.atd!=null?sx.atd:null,dl=atd!=null?Math.round(atd-l.dep):null;if(sx&&sx.atd!=null&&!(o&&o.atd!=null))S.smp.ops=1;
    const sop=sopOf(l),dc=sop&&sop.dc&&sop.dc.some(x=>x[0])?sop.dc.filter(x=>x[0]):(sx&&sx.dc)||[];
    const xr=opxOf(l),sc=xr&&xr.sc!=null?+xr.sc:(useS&&p.f!=null?Math.round(p.f*(.45+trH('scs'+l.from)*.3+(trH('sc'+l.id)-.5)*.1)):null);
    if(sc!=null&&p.f!=null){S.sc+=sc;S.scB+=p.f;S.scN++;if(!(xr&&xr.sc!=null))S.smp.ops=1;}
    let rm=0,late15=false,lateG=false,need=false;
    if(dl!=null){S.known++;D.known++;late15=dl>=OT;if(!late15){S.on15++;D.on15++;}
      if(dl>0){const sum=dc.reduce((s,x)=>s+(+x[1]||0),0);rm=dc.reduce((s,x)=>s+(RS.has(x[0])?(+x[1]||0):0),0);if(!sum&&dc.length&&RS.has(dc[0][0]))rm=dl;   // 분을 안 적었으면 주 원인으로 판단
        if(rm>th&&dl>th){lateG=true;S.lateG++;D.lateG++;}
        if(dl>=DCM&&!dc.length){need=true;S.need++;}
        if(late15){S.dmin+=dl;const mc=dc.length?dc[0][0]:'',g=mc&&DLYM[mc]?DLYM[mc][2]:'?',c=S.cause[g]=S.cause[g]||{g,n:0,min:0,resp:0};c.n++;c.min+=dl;if(RS.has(mc))c.resp=1;}
        if(lateG||late15)S.late.push({l,d:e.d,dl,dc,rm,lateG,late15,rmk:(sop&&sop.rm)||''});}}
    S.rows.push({l,d:e.d,dl,atd,dc,p,seats,sc,lateG,late15,need});}
  // DSR(지점 통화 기록만) — 기록이 없고 예시값이 켜져 있으면 예시
  const cu=stCur(st),ds=dstr(a),de=dstr(b),I={};let rd=false,nd=0;plnInit();
  for(const k in DB.dsr){const r=DB.dsr[k];if(r.del)continue;const i=k.indexOf('|');if(k.slice(0,i)!==st)continue;const d=k.slice(i+1);if(d<ds||d>de||(r.cur||cu)!==cu)continue;rd=true;nd++;for(const id in r.v||{}){const x=r.v[id];I[id]=I[id]||[0,0];I[id][0]+=+x[0]||0;I[id][1]+=+x[1]||0;}}
  if(!rd&&DB.ui.sample)for(const d in S.day){const D=S.day[d];if(!D.pax)continue;const o=dsrSmp(st,dstr(+d),D.pax,cu);S.smp.dsr=1;nd++;for(const id in o){I[id]=I[id]||[0,0];I[id][0]+=o[id][0];I[id][1]+=o[id][1];}}
  let tot=0,anc=0,cnt=0;for(const id in I){tot+=I[id][1];cnt+=I[id][0];if(id!=='tk')anc+=I[id][1];}S.dsr={cur:cu,I,tot,anc,cnt,nd};
  // 비정상 보고
  const IR=[];let ri=false;for(const k in DB.irr){const r=DB.irr[k];if(r.del||r.st!==st||r.d<ds||r.d>de)continue;ri=true;IR.push(Object.assign({id:k},r));}
  if(!ri&&DB.ui.sample){const t0=dnum(today());for(const d in S.day){const D=S.day[d],h=trH('ir'+st+'|'+d),R=S.rows.filter(x=>x.d===+d);if(!D.dep||!R.length||h>=.17)continue;const x=R[Math.floor(trH('if'+st+d)*R.length)%R.length],fn=x.l.fn+' '+x.l.from+'–'+x.l.to,old=t0-(+d)>3;S.smp.irr=1;
      IR.push(h<.08?{smp:1,st,d:dstr(+d),fn,ty:'수하물 사고',ct:'승객 1명 수하물 미도착 — 사고 접수',act:old?'다음 편으로 연결해 전달 완료':'다음 편 연결 예정',stt:old?'완료':'진행 중'}:h<.13?{smp:1,st,d:dstr(+d),fn,ty:'승객(부상 · 질병 · 소란)',ct:'휠체어 승객 사전 신청 누락',act:'현장 대응 완료, 예약 단계 확인 요청',stt:'완료'}:{smp:1,st,d:dstr(+d),fn:'',ty:'시설 · 장비',ct:'체크인 카운터 수하물 벨트 20분 정지',act:'공항 시설 측 복구, 옆 카운터로 분산 수속',stt:'완료'});}}
  S.irr=IR.sort((x,y)=>(x.d+(x.tm||'')).localeCompare(y.d+(y.tm||'')));S.bag=IR.filter(x=>x.ty==='수하물 사고').length;
  S.lf=S.seats?S.pax/S.seats*100:null;S.otp15=S.known?S.on15/S.known*100:null;S.otpG=S.known?(S.known-S.lateG)/S.known*100:null;
  const den=S.brd||S.pax;S.mbr=den?S.bag/den*1000:null;S.self=S.scB?S.sc/S.scB*100:null;S.nsr=S.nsB?S.ns/S.nsB*100:null;return S;}
function trAgg(st,a,b){return trSum(st,trEv(a,b,st)[st]||[],a,b);}
/* 다음 기간 전망: 출발 편의 현재 예약률 · 단체 */
function trNext(st,a,b){let n=0,s=0,p=0,g=0,gs=0;for(const e of (trEv(a,b,st)[st]||[])){if(e.k!=='D'||e.l.cnl||opxPick(e.l,typeof LV!=='undefined'&&lvCfg().src!=='demo'?LV.recs[e.l.id]:null)?.st==='CNL')continue;n++;const r=stPax(e.l);if(r&&r.b!=null){p+=r.b;s+=seatsOf(e.l);}const G=grpSum(e.l);if(G.n){g+=G.n;gs+=G.tot;}}return {n,lf:s?p/s*100:null,g,gs};}

/* ── 표시 도우미 ── */
const trPct=(v,n)=>v==null||!isFinite(v)?'–':v.toFixed(n==null?1:n);
const trSgn=(v,n)=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(n==null?1:n);
function trMoney(v,cu){if(v==null)return ['–',''];if(typeof SDL!=='undefined'&&SDL.lang==='en'){const f=x=>(Math.round(x*100)/100).toLocaleString('en-US');return v>=1e9?[f(v/1e9),'bn '+cu]:v>=1e6?[f(v/1e6),'m '+cu]:[Math.round(v).toLocaleString('en-US'),cu];}   /* 3.143.1 영어판 금액 */if(cu==='KRW')return v>=1e8?[(v/1e8).toFixed(2),'억 원']:v>=1e4?[Math.round(v/1e4).toLocaleString(),'만 원']:[Math.round(v).toLocaleString(),'원'];
  if(cu==='JPY')return v>=1e4?[(Math.round(v/1e3)/10).toLocaleString(),'만 엔']:[Math.round(v).toLocaleString(),'엔'];return [Math.round(v).toLocaleString(),cu];}
const trMon=(v,cu)=>trMoney(v,cu).join('').replace(/([\d.,]+)(억|만)?\s*(원|엔)$/,'$1$2 $3').replace(/([\d,]+)([A-Z]{3})$/,'$1 $2');
const trDay=n=>dstr(n).slice(5)+' '+DOWK[isoDow(n)];
const trDcTxt=dc=>{const en=typeof SDL!=='undefined'&&SDL.lang==='en';return dc&&dc.length?dc.map(x=>x[0]+(DLYM[x[0]]?' '+DLYM[x[0]][en?3:4]:'')+(x[1]?' '+x[1]+(en?' min':'분'):'')).join(' / '):'';};
const trClock=(st,t)=>{const s=hm(t,sOff(st,t));return s.slice(0,2)+':'+s.slice(2);};

/* ═════════ 지점 보고(주간 · 월간) ═════════ */
const SRP={st:'',k:'W',d:''};
function srpRecK(R){return R.st+'|'+R.P.k+'|'+dstr(R.P.a);}
/* 예시값이 들어간 항목 이름(현재 기간 S · 비교 기간 S0 각각 — 4차 검수 S4-05) */
const trSmpL=X=>X&&X.smp?[X.smp.ops?'운항 실적':'',X.smp.pax?'승객':'',X.smp.dsr?'DSR':'',X.smp.irr?'비정상 보고':''].filter(Boolean):[];
function srpBuild(st,k,d){const P=trPeriod(k,d),S=trAgg(st,P.a,P.b),S0=trAgg(st,P.pa,P.pb),NX=trNext(st,P.na,P.nb),C=skpCfg(),t0=dnum(today());
  const R={st,P,S,S0,NX,C,rec:stRec('srp',st+'|'+P.k+'|'+dstr(P.a))||{}};
  // 다가오는 기한(오늘부터 30일) · 지난 업무
  R.dl=[];try{rtkItems(st,30).forEach(x=>{if(!x.done)R.dl.push({dd:x.dd,t:x.t.nm,date:x.date,k:'rt'});});}catch(e){}
  try{sfQualList(st,30).forEach(x=>R.dl.push({dd:x.dd,t:tL(`${x.what} 만료 ${x.n}명`,`${x.what==='공항 출입증'?'Airport pass':x.what.replace(/ 자격$/,' qualification')} · expiring or expired: ${x.n}`),sub:tL(x.dd<0?'만료됨 — 근무 배치 불가':'만료 뒤 근무 배치 불가',x.dd<0?'Expired — not eligible for duty':'Not eligible for duty after expiry'),date:x.date,k:'ql'}));}catch(e){}
  R.dl.sort((x,y)=>x.dd-y.dd);{const seen={},ql=R.dl.filter(x=>x.k==='ql'),rt=R.dl.filter(x=>{if(x.k!=='rt')return false;if(x.dd<0)return true;if(seen[x.t])return false;seen[x.t]=1;return true;});R.dlN=ql.length+rt.length;R.dl=ql.concat(rt.slice(0,Math.max(4,10-ql.length))).sort((x,y)=>x.dd-y.dd);}   // 업무마다 다음 기한 하나 · 자격 만료는 늘 넣음
  // 업무: 기간 안에 완료한 것 · 다음 기간 예정
  const opsAct=r=>r&&!r.del&&HMCAT[r.c]&&['ops','all'].includes(HMCAT[r.c][2]);
  R.done=[];R.todo=[];try{rtkDoneIn(st,P.a,P.b).forEach(x=>R.done.push(x.t.nm+'('+dstr(x.n).slice(5)+')'));rtkOcc(st,P.na,P.nb).forEach(x=>{if(!x.done)R.todo.push(x.t.nm+'('+dstr(x.n).slice(5)+')');});}catch(e){}
  Object.values(DB.act||{}).filter(opsAct).forEach(r=>{if(r.st==='d'&&r.doneAt&&Math.floor((r.doneAt/60000+sOff(st,r.doneAt/60000))/1440)>=P.a&&Math.floor((r.doneAt/60000+sOff(st,r.doneAt/60000))/1440)<=P.b)R.done.push(r.what||r.txt||'조치');else if(r.st!=='d'&&r.st!=='h'&&r.due&&dnum(r.due)>=P.na&&dnum(r.due)<=P.nb)R.todo.push((r.what||r.txt||'조치')+'('+r.due.slice(5)+')');});
  // 확인할 것
  R.chk=[];if(S.need)R.chk.push(`지연 코드 미입력 ${S.need}편`);const noB=S.dep-S.nF;if(S.dep&&noB>0&&!S.smp.pax)R.chk.push(`탑승 인원 미입력 ${noB}편`);
  const open=S.irr.filter(x=>x.stt!=='완료').length;if(open)R.chk.push(`처리 중인 비정상 보고 ${open}건`);const od=R.dl.filter(x=>x.dd<0&&x.k==='rt').length;if(od)R.chk.push(`기한 지난 정기 업무 ${od}건`);
  R.dl.filter(x=>x.k==='ql').forEach(x=>R.chk.push(x.t));
  R.past=P.b<t0;R.lfLab=S.nF===S.nP&&S.nP?'탑승률':S.nF?'탑승률(일부 예약 기준)':'예약률';return R;}
function srpLead(R){const S=R.S,S0=R.S0,P=R.P,C=R.C,cu=S.dsr.cur,a=[];if(!S.dep&&!S.arr&&!S.cnl)return tL(S.plan?`이 기간에는 아직 운항한 편이 없습니다(예정 ${S.plan}편).`:'이 기간에 이 지점을 출발 · 도착하는 편이 없습니다.',S.plan?`No flights operated yet (${S.plan} scheduled).`:'No arrivals or departures at this station during this period.');
  if(typeof SDL!=='undefined'&&SDL.lang==='en'){const pvE=(typeof i18nT==='function'&&i18nT(P.pv))||P.pv,lfE=S.nF&&S.nF<S.nP?'Load factor (partly based on bookings)':(typeof i18nT==='function'&&i18nT(R.lfLab.replace(/\(.*/,'')))||'Load factor';   /* 3.139.1 영어판: 지점 보고 요약 문장 */
    let s=`<b>${S.dep+S.arr} flight${S.dep+S.arr===1?'':'s'}</b> operated (${S.cnl} cancelled)`;if(S.lf!=null){s+=`, ${lfE} <b>${trPct(S.lf)}%</b>`;if(S0.lf!=null){const df=S.lf-S0.lf;s+=Math.abs(df)<.05?`, unchanged from ${pvE}`:`, ${df>0?'up':'down'} <b>${Math.abs(df).toFixed(1)} pp</b> from ${pvE}`;}}a.push(s+'.');
    if(S.otpG!=null){let t=`Ground-caused on-time rate was <b>${trPct(S.otpG)}%</b>, ${S.otpG>=C.tg?'meeting':'below'} the ${C.tg}% target`;if(S.dsr.tot){const g=S0.dsr.tot?(S.dsr.tot/S0.dsr.tot-1)*100:null;t+=`, and airport sales were <b>${trMon(S.dsr.tot,cu)}${g!=null?' ('+trSgn(g,0)+'%)':''}</b>`;}a.push(t+'.');}
    else if(S.dsr.tot)a.push(`Airport sales were <b>${trMon(S.dsr.tot,cu)}</b>.`);
    if(R.chk.length)a.push('Check: '+R.chk.slice(0,3).map(x=>srpRaw(srpAttention(x))).join(' · ')+(R.chk.length>3?' …':''));return a.join(' ');}
  let s=`<b>${S.dep+S.arr}편</b> 운항(결항 ${S.cnl})`;if(S.lf!=null){s+=`, ${R.lfLab} <b>${trPct(S.lf)}%</b>`;if(S0.lf!=null){const df=S.lf-S0.lf;s+=Math.abs(df)<.05?`로 ${P.pv}와 같습니다`:`로 ${P.pv}보다 <b>${Math.abs(df).toFixed(1)}p</b> ${df>0?'올랐습니다':'내렸습니다'}`;}else s+='입니다';}else s+='입니다';a.push(s+'.');
  if(S.otpG!=null){let t=`지상 원인 정시율은 <b>${trPct(S.otpG)}%</b>로 목표(${C.tg}%)${S.otpG>=C.tg?'를 지켰':'에 못 미쳤'}`;
    if(S.dsr.tot){const g=S0.dsr.tot?(S.dsr.tot/S0.dsr.tot-1)*100:null;t+=`고, 공항 판매는 <b>${trMon(S.dsr.tot,cu)}${g!=null?'('+trSgn(g,0)+'%)':''}</b>입니다`;}else t+='습니다';a.push(t+'.');}
  else if(S.dsr.tot)a.push(`공항 판매는 <b>${trMon(S.dsr.tot,cu)}</b>입니다.`);
  if(R.chk.length)a.push(R.chk.slice(0,3).join(' · ')+(R.chk.length>3?' 등':'')+'은 확인이 필요합니다.');return a.join(' ');}
function srpPassengers(S,en=SDL.lang==='en'){
  if(!S.nP)return '–';
  const split=S.nF>0&&S.nF<S.nP;
  const b=en?'Booked '+num(S.pax-S.brd):'예약 '+num(S.pax-S.brd)+'명';
  const f=en?'Boarded '+num(S.brd):'탑승 '+num(S.brd)+'명';
  return split?f+' + '+b:S.nF?f:b;
}
// 영어 인쇄 창에는 본창의 번역 관찰자가 없다. 기본 라벨과 사용자 자료를 분리해 렌더 단계에서 처리.
const srpRaw=v=>'<span data-noi18n>'+esc(v||'')+'</span>';
const srpEnName=(name,list)=>SDL.lang==='en'&&list===DSR0?(i18nT(name)||name):name;
const srpTy=t=>SDL.lang==='en'?(['Delay','Cancellation','Diversion','Aircraft change','Baggage incident','Passenger incident','Denied boarding / overbooking','Safety and security','Facilities and equipment','Other'][STIRR.indexOf(t)]||t):t.replace(/\(.*/,'');
const srpSampleEn={
  '승객 1명 수하물 미도착 — 사고 접수':'One missing bag reported',
  '다음 편으로 연결해 전달 완료':'Forwarded on the next flight and delivered',
  '다음 편 연결 예정':'To be forwarded on the next flight',
  '휠체어 승객 사전 신청 누락':'Wheelchair assistance request missing',
  '현장 대응 완료, 예약 단계 확인 요청':'Assistance provided. Booking review requested.',
  '체크인 카운터 수하물 벨트 20분 정지':'Check-in baggage belt stopped for 20 min',
  '공항 시설 측 복구, 옆 카운터로 분산 수속':'Airport facilities restored service. Passengers redirected to adjacent counters.'
};
const srpIncident=(x,v)=>SDL.lang==='en'&&x.smp&&Object.hasOwn(srpSampleEn,v)?srpSampleEn[v]:v;
function srpAttention(t){
  return t.replace(/^지연 코드 미입력 (\d+)편$/,'Missing delay codes: $1')
    .replace(/^탑승 인원 미입력 (\d+)편$/,'Missing boarding counts: $1')
    .replace(/^처리 중인 비정상 보고 (\d+)건$/,'Open incident reports: $1')
    .replace(/^기한 지난 정기 업무 (\d+)건$/,'Overdue tasks: $1');
}
function srpDailyEn(h){
  const body=document.createElement('div');
  body.innerHTML=h;
  i18nNode(body);
  return body.innerHTML;
}
function srpEnText(R){
  const {S,S0,P,NX}=R,items=dsrItems();
  const text=document.createElement('div');text.innerHTML=srpLead(R);
  const delta=(a,b)=>a==null||b==null?'':` (${trSgn(a-b)} pp vs previous day)`;
  const L=[`Daily station report · ${R.st} · ${P.lab}`,text.textContent,'','Key metrics',
    `Departures ${S.dep} · Arrivals ${S.arr} · Cancelled ${S.cnl}`,
    `${i18nT(R.lfLab)||'Load factor'}: ${trPct(S.lf)}%${delta(S.lf,S0.lf)} · ${srpPassengers(S,true)}`,
    `Ground operations OTP: ${trPct(S.otpG)}% (target ${R.C.tg}%) · Overall OTP (${otL()}): ${trPct(S.otp15)}%${delta(S.otp15,S0.otp15)}`];
  if(S.dsr.tot){
    L.push('Airport sales: '+trMon(S.dsr.tot,S.dsr.cur)+(S0.dsr.tot?' ('+trSgn((S.dsr.tot/S0.dsr.tot-1)*100,0)+'% vs previous day)':''));
    for(const x of items){const a=S.dsr.I[x.id];if(a)L.push(`- ${srpEnName(x.nm,items)}: ${a[0]} · ${trMon(a[1],S.dsr.cur)}`);}
  }
  L.push('Baggage incidents: '+S.bag+(S.mbr!=null?' ('+S.mbr.toFixed(2)+' per 1,000)':'')+(S.self!=null?' · Self check-in '+trPct(S.self,0)+'%':'')+(S.nsr!=null?' · No-show rate '+trPct(S.nsr)+'%':''));
  for(const c of Object.values(S.cause))L.push(`- ${DLYG[c.g]?.[1]||'Missing code'}: ${c.n} / ${c.min} min${c.resp?' (station)':''}`);
  for(const x of S.late.filter(x=>x.lateG))L.push(`Station delay > ${R.C.th} min · ${x.l.fn} +${x.dl} min ${trDcTxt(x.dc)}`);
  L.push('','Incidents and notes');
  for(const x of S.irr)L.push(`- ${x.d} [${srpTy(x.ty)}] ${x.fn||''} ${srpIncident(x,x.ct||'')} — ${srpIncident(x,x.act||'')} (${x.stt==='완료'?'Closed':'Open'})`);
  if(!S.irr.length)L.push('None');
  if(R.dl.length)L.push('','Deadlines');
  for(const x of R.dl)L.push(`- ${x.date} · ${x.t}${x.dd<0?' (overdue)':''}`);
  L.push('','Tomorrow',`Departures ${NX.n} · Current booking rate ${trPct(NX.lf,0)}% · Groups ${NX.g} · Seats ${NX.gs}`,
    'Completed: '+(R.done.join(', ')||'None'),'Planned: '+(R.todo.join(', ')||'None'));
  if(R.rec.req)L.push('HQ requests / notes: '+R.rec.req);
  for(const [x,label] of [[S,'Includes sample data'],[S0,'Previous day includes sample data. Changes are indicative only']]){
    const a=trSmpL(x);if(a.length)L.push(label+': '+a.map(t=>i18nT(t)||t).join(', '));
  }
  return L.join('\n');
}
function srpHtml(R,opt){opt=opt||{};const S=R.S,S0=R.S0,P=R.P,C=R.C,st=R.st,cu=S.dsr.cur,none=!S.dep&&!S.arr&&!S.cnl;
  const dif=(v,v0,u,n)=>v==null||v0==null?'':`<b class="${v-v0>=0?'up':'dn'}">${v-v0>=0?'▲':'▼'} ${Math.abs(v-v0).toFixed(n==null?1:n)}${u==='p'?tL('p',' pp'):u}</b> `+tL(`${P.pv} 대비`,`vs ${(typeof i18nT==='function'&&i18nT(P.pv))||P.pv}`);
  const smp=trSmpL(S),smp0=trSmpL(S0).filter(x=>!smp.includes(x));
  const k=(t,v,u,d)=>`<div class="srk"><div class="t">${t}</div><div class="v">${v}${u?`<small>${u}</small>`:''}</div><div class="d">${d||'&nbsp;'}</div></div>`;
  const stt=(c,t)=>`<span class="srst ${c}">${t}</span>`;
  const M=trMoney(S.dsr.tot||null,cu),g=S.dsr.tot&&S0.dsr.tot?(S.dsr.tot/S0.dsr.tot-1)*100:null,its=dsrItems();
  const share=S.dsr.tot?its.filter(x=>S.dsr.I[x.id]&&S.dsr.I[x.id][1]).sort((x,y)=>S.dsr.I[y.id][1]-S.dsr.I[x.id][1]).slice(0,2).map(x=>`${its===DSR0?esc(srpEnName(x.nm,its).replace(/\(.*/,'')):srpRaw(x.nm)} ${Math.round(S.dsr.I[x.id][1]/S.dsr.tot*100)}%`).join(' · '):'';
  let h=`<header class="srh"><div><div class="kick">${P.nm} 지점 보고</div><h1>${esc(DB.stn[st]?DB.stn[st].n:st)} ${esc(st)}<small>${P.lab} · ${P.sub}</small></h1></div>
    <div class="meta"><b>${today().slice(5)}(${DOWK[isoDow(dnum(today()))]}) 기준 자동 작성</b>${tL('자료: 지점 현황 · 예약 · 정기 업무','Source: Station status, bookings and recurring tasks')}${u().me?tL(' · 작성 ',' · By ')+'<span data-noi18n>'+esc(u().me)+'</span>':''}${R.chk.length?`<br><span class="srchk">${tL(`확인할 것 ${R.chk.length}건`,`Items to check: ${R.chk.length}`)}</span>`:''}${smp.length?`<br><span class="srsmp">${tL(`예시값 포함: ${smp.join(' · ')}`,'Includes samples: '+smp.map(t=>i18nT(t)||t).join(' · '))}</span>`:''}${smp0.length?`<br><span class="srsmp">${tL(`비교 기준(${P.pv}) 예시값: ${smp0.join(' · ')} — 증감은 참고용`,`Sample data (${i18nT(P.pv)||P.pv}): ${smp0.map(t=>i18nT(t)||t).join(' · ')} — changes are indicative only`)}</span>`:''}</div></header>
   <p class="lead">${srpLead(R)}</p>`;
  if(none&&P.k!=='D')return h+`<footer class="srf"><span>${S.plan?'운항 뒤에 실적이 채워집니다.':''}</span><span>© ac-note.com</span></footer>`;
  h+=`<h2>핵심 지표</h2><div class="srks">
    ${k('운항',S.dep+S.arr,tL('편',S.dep+S.arr===1?' flight':' flights'),`출발 ${S.dep} · 도착 ${S.arr} · 결항 ${S.cnl}${S.plan?' · 예정 '+S.plan:''}`)}
    ${k(R.lfLab,trPct(S.lf),'%',`${dif(S.lf,S0.lf,'p')}${S.lf!=null&&S0.lf!=null?' · ':''}${srpPassengers(S)}`)}
    ${k('지상 원인 정시율',trPct(S.otpG),'%',S.otpG==null?'실제 출발 시각이 없습니다':`목표 ${C.tg}% ${S.otpG>=C.tg?stt('ok','달성'):stt('err','미달')}${S.need?' · 코드 미입력 '+S.need+'편':''}`)}
    ${k(`전체 정시율(${otL()})`,trPct(S.otp15),'%',S.otp15==null?'':`${dif(S.otp15,S0.otp15,'p')}${S0.otp15!=null?' · ':''}${tL(`출발 ${S.known}편 기준`,`based on ${S.known} departure${S.known===1?'':'s'}`)}`)}
    ${k('공항 판매(DSR)',M[0],M[1],S.dsr.tot?`${g!=null?`<b class="${g>=0?'up':'dn'}">${g>=0?'▲':'▼'} ${Math.abs(g).toFixed(0)}%</b> `:''}${share}`:'기록 없음')}
    ${k('수하물 사고(1,000명당)',S.mbr==null?'–':S.mbr.toFixed(2),'',`${S.bag}건${S.irr.some(x=>x.ty==='수하물 사고'&&x.stt!=='완료')?' '+stt('warn','처리 중'):''}${S.self!=null?' · 셀프 체크인 '+trPct(S.self,0)+'%':''}`)}</div>`;
  // 날짜별(주간) · 주별(월간)
  const days=[];for(let n=P.a;n<=P.b;n++)days.push(n);let rows;
  const bar=(v,c)=>`<div class="srbar"><i${c?' class="'+c+'"':''} style="width:${Math.max(0,Math.min(100,v||0)).toFixed(0)}%"></i></div>`;
  const dRow=(lab,D,n)=>`<tr${n!=null&&!opt.print?` data-srday="${dstr(n)}" title="지점 현황의 이 날짜로"`:''}><td class="l">${lab}</td><td>${D.dep||'–'}</td><td>${D.seats?(D.pax/D.seats*100).toFixed(0)+'%':'–'}</td><td class="b">${D.seats?bar(D.pax/D.seats*100):''}</td><td>${D.known?D.on15+'/'+D.known:'–'}</td><td>${D.cnl||'–'}</td></tr>`;
  if(P.k==='W')rows=days.map(n=>dRow(trDay(n),S.day[n]||{},n));
  else{const W={};days.forEach(n=>{const a=n-(isoDow(n)-1),D=S.day[n];if(!D)return;const w=W[a]=W[a]||{dep:0,seats:0,pax:0,known:0,on15:0,cnl:0};for(const f in w)w[f]+=D[f]||0;});rows=Object.keys(W).sort((x,y)=>x-y).map(a=>dRow(`${dstr(Math.max(+a,P.a)).slice(5)} ~ ${dstr(Math.min(+a+6,P.b)).slice(5)}`,W[a]));}
  const CA=Object.values(S.cause).sort((x,y)=>y.min-x.min),cmx=Math.max(1,...CA.map(c=>c.min)),n15=S.known-S.on15;
  const gl=S.late.filter(x=>x.lateG).slice(0,4);
  if(P.k==='D'){
    const H={},hour=l=>H[trClock(st,l.dep).slice(0,2)]??={dep:0,seats:0,pax:0,known:0,on15:0,cnl:0};
    for(const l of S.cnlDep)hour(l).cnl++;
    for(const x of S.rows){
      const o=hour(x.l),pax=x.p.f??x.p.b;
      o.dep++;if(pax!=null){o.seats+=x.seats;o.pax+=pax;}
      if(x.dl!=null){o.known++;if(!x.late15)o.on15++;}
    }
    rows=Object.keys(H).sort().map(hh=>dRow(hh+':00',H[hh]));}
  h+=`<div class="sr2"><section><h2>${P.k==='D'?'시간대별 출발':P.k==='W'?'날짜별':'주별'}</h2><table class="srt"><thead><tr><th>${P.k==='D'?'시간':P.k==='W'?'날짜':'기간'}</th><th>출발</th><th>${R.lfLab}</th><th></th><th>정시</th><th>결항</th></tr></thead><tbody>${rows.join('')}</tbody></table></section>
    <section><h2>지연 원인(${otpMin()}분 이상 ${n15}편)</h2>${CA.length?CA.map(c=>`<div class="srrc${c.resp?' own':''}"><span class="lbl">${c.g==='?'?'코드 미입력':esc(DLYG[c.g][SDL.lang==='en'?1:0])}</span>${bar(c.min/cmx*100,c.resp?'':'g')}<span class="n">${c.n}편 · ${c.min}분</span></div>`).join('')+`<div class="srlg"><span><i></i>지점 책임(평가 대상)</span><span><i class="g"></i>그 밖의 원인</span></div>`:`<p class="srnone">${S.known?otpMin()+'분 이상 지연한 출발 편이 없습니다.':'실제 출발 시각 자료가 없습니다.'}</p>`}
    ${gl.length?`<p class="srnote">지점 책임 ${C.th}분 초과 ${S.lateG}편: ${gl.map(x=>`${dstr(x.d).slice(5)} ${esc(x.l.fn)} +${x.dl}분(코드 ${esc(x.dc.map(q=>q[0]+(q[1]?' '+q[1]+'분':'')).join(', '))})`).join(' · ')}${S.lateG>gl.length?' 등':''}</p>`:''}</section></div>`;
  h+=`<h2>비정상 · 특이 사항</h2>${S.irr.length?`<ul class="srev">${S.irr.slice(0,opt.print?S.irr.length:12).map(x=>`<li><span class="dt">${x.d.slice(5)}</span><span><span class="srtg">${esc(srpTy(x.ty))}</span> ${x.fn?esc(x.fn.split(' ')[0])+' ':''}${srpRaw(srpIncident(x,x.ct))}${x.act?' — '+srpRaw(srpIncident(x,x.act)):''}${x.stt!=='완료'?' '+stt('warn','처리 중'):''}</span></li>`).join('')}</ul>${S.irr.length>12&&!opt.print?`<p class="srnote">${tL(`그 밖에 ${S.irr.length-12}건 — 인쇄 · 복사에는 모두 포함됩니다.`,`${S.irr.length-12} more. Print and copy include all incidents.`)}</p>`:''}`:'<p class="srnone">기록된 비정상 보고가 없습니다.</p>'}`;
  if(P.k==='D'){const LT=S.late.slice().sort((x,y)=>x.l.dep-y.l.dep),its2=dsrItems().filter(x=>S.dsr.I[x.id]&&(S.dsr.I[x.id][0]||S.dsr.I[x.id][1]));
    const sumP=key=>{const a=S.rows.map(x=>x.p[key]).filter(v=>v!=null);return a.length?num(a.reduce((s,v)=>s+v,0))+tL('명',' pax'):'–';};
    const ltLab=tL(`지연 편(정시 기준 이상 또는 지점 책임 초과 ${LT.length}편)`,`Delays (OTP or station threshold): ${LT.length}`);
    h+=`<h2>${ltLab}</h2>${LT.length?`<table class="srt srlate"><thead><tr><th>편명</th><th>구간</th><th>계획</th><th>지연(분)</th><th>지연 코드</th><th>지점 책임</th></tr></thead><tbody>${LT.map(x=>`<tr${opt.print?'':` data-srday="${dstr(x.d)}" data-srid="${esc(x.l.id)}"`}><td>${esc(x.l.fn)}</td><td>${x.l.from}–${x.l.to}</td><td>${trClock(st,x.l.dep)}</td><td>+${x.dl}</td><td class="l">${x.dc&&x.dc.length?esc(trDcTxt(x.dc)):'<b class="dn">미입력</b>'}</td><td>${x.lateG?stt('err','초과'):'–'}</td></tr>`).join('')}</tbody></table>`:`<p class="srnone">${S.known?otpMin()+'분 이상 지연한 출발 편이 없습니다.':'실제 출발 시각 자료가 없습니다.'}</p>`}`;
    h+=`<div class="sr2"><section><h2>승객 · 수하물</h2><table class="srt"><tbody><tr><td class="l">예약</td><td>${sumP('b')}</td></tr><tr><td class="l">탑승${S.nF<S.dep?` (입력 ${S.nF}/${S.dep}편)`:''}</td><td>${sumP('f')}</td></tr><tr><td class="l">유아</td><td>${sumP('fi')}</td></tr><tr><td class="l">노쇼</td><td>${sumP('ns')}${S.nsr==null?'':' ('+trPct(S.nsr)+'%)'}</td></tr><tr><td class="l">수하물 사고</td><td>${S.bag}건</td></tr><tr><td class="l">셀프 체크인</td><td>${S.self!=null?trPct(S.self,0)+'%':'–'}</td></tr></tbody></table></section>
      <section><h2>공항 판매(DSR) 항목별</h2>${its2.length?`<table class="srt"><thead><tr><th>항목</th><th>건수</th><th>금액</th></tr></thead><tbody>${its2.map(x=>`<tr><td class="l">${srpRaw(srpEnName(x.nm,its))}</td><td>${num(S.dsr.I[x.id][0]||0)}</td><td>${trMon(S.dsr.I[x.id][1]||0,cu)}</td></tr>`).join('')}<tr class="tot"><td class="l">합계</td><td></td><td>${trMon(S.dsr.tot,cu)}</td></tr></tbody></table>`:'<p class="srnone">기록 없음</p>'}</section></div>`;}
  const dd=x=>x.dd<0?`<b class="srdd r">${-x.dd}일 지남</b>`:x.dd===0?'<b class="srdd r">오늘</b>':`<b class="srdd${x.dd<=10?' a':''}">D-${x.dd}</b>`;
  h+=`<div class="sr2"><section><h2>기한(지난 것 · 30일 안)</h2>${R.dl.length?`<ul class="srev sdl">${R.dl.map(x=>`<li>${dd(x)}<span>${x.k==='ql'?'<b data-noi18n>'+esc(x.t)+'</b>':srpRaw(x.t)} · ${x.date.slice(5)}${x.sub?' — '+esc(x.sub):''}</span></li>`).join('')}</ul>`:'<p class="srnone">기한이 지났거나 30일 안에 오는 정기 업무 · 자격 만료가 없습니다.</p>'}</section>
    <section><h2>${P.k==='D'?tL('내일 전망','Outlook for tomorrow'):P.nx+' 전망'}</h2><div class="srks two">${k('예약률(현재)',trPct(R.NX.lf,0),'%',`출발 ${R.NX.n}편 기준`)}${k('단체',R.NX.g,tL('건',''),R.NX.g?`좌석 ${num(R.NX.gs)}석`:'잡힌 단체 없음')}</div></section></div>`;
  const li=a=>a.length?'<ul>'+a.slice(0,8).map(x=>`<li data-noi18n>${esc(x)}</li>`).join('')+'</ul>':'<p class="srnone">없음</p>';
  const ta=(id,v,ph)=>opt.print?(v?`<div class="srtxt" data-noi18n>${esc(v).replace(/\n/g,'<br>')}</div>`:'<p class="srnone">없음</p>'):`<textarea id="${id}" rows="3" placeholder="${ph}" ${canEdit(st,st)?'':'disabled'}>${esc(v||'')}</textarea>`;
  h+=`<h2>업무</h2><div class="sr3"><div class="srbox"><h3>${P.k==='D'?'오늘 완료':'이 기간 완료'}</h3>${li(R.done)}</div><div class="srbox"><h3>${P.k==='D'?tL('내일 예정','Planned for tomorrow'):P.nx+' 예정'}</h3>${li(R.todo)}</div><div class="srbox"><h3>본사 요청 · 메모</h3>${ta('srpReq',R.rec.req,'예: 휠체어 사전 신청 확인 절차 공유 요청')}</div></div>`;
  // 편별 실적(Payload)
  const pr=S.rows.map(x=>`<tr${opt.print?'':` data-srday="${dstr(x.d)}" data-srid="${esc(x.l.id)}"`}><td class="l">${trDay(x.d)}</td><td data-noi18n>${esc(x.l.fn)}</td><td>${x.l.from}–${x.l.to}</td><td>${trClock(st,x.l.dep)}</td><td>${x.atd!=null?trClock(st,x.atd):'–'}</td><td>${x.dl==null?'–':x.dl>0?'+'+x.dl:x.dl}</td><td class="l">${x.dc.length?esc(x.dc.map(q=>q[0]+(q[1]?'/'+q[1]:'')).join(' ')):(x.need?'미입력':'')}</td><td>${x.seats}</td><td>${x.p.b!=null?x.p.b:'–'}</td><td>${x.p.f!=null?x.p.f:'–'}</td><td>${x.p.fi!=null?x.p.fi:'–'}</td><td>${x.p.f!=null?(x.p.f/x.seats*100).toFixed(0)+'%':x.p.b!=null?(x.p.b/x.seats*100).toFixed(0)+'%':'–'}</td><td>${x.p.ns!=null?x.p.ns:'–'}</td><td>${x.sc!=null?x.sc:'–'}</td></tr>`).join('');
  h+=`<details class="srdet"${opt.open||P.k==='D'?' open':''}><summary>편별 실적 표(출발 ${S.rows.length}편)</summary><div class="srscr"><table class="srt pay"><thead><tr><th>날짜</th><th>편명</th><th>구간</th><th>계획</th><th>실제</th><th>지연(분)</th><th>지연 코드/분</th><th>좌석</th><th>예약</th><th>탑승</th><th>유아</th><th>${R.lfLab}</th><th>노쇼</th><th>셀프</th></tr></thead><tbody>${pr}</tbody></table></div></details>`;
  if(P.k==='D')h+=`<div class="srsign"><div><span>${tL('작성','Prepared by')}</span><b data-noi18n>${u().me?esc(u().me):''}</b></div><div><span>${tL('검토','Reviewed')}</span><b></b></div><div><span>${tL('승인','Approved')}</span><b></b></div></div>`;
  h+=`<footer class="srf"><span>${tL(`정시 = 출발 지연 ${otpMin()}분 미만 · 지상 원인 = 지연 코드 ${esc(C.codes)}의 분 합계가 ${C.th}분 이하 · ${S.nF?(S.nF<S.nP?'탑승률 = 탑승(미입력 시 예약)':'탑승률 = 탑승'):'예약률 = 예약'} ÷ 공급석 · 수하물 사고 = 건수 ÷ 출발 ${S.brd?'탑승':'예약'} 인원 × 1,000${smp.length?' · 예시값은 실제 기록을 입력하면 사라집니다':''}`,`On time = departure delay under ${otpMin()} min · ground-caused = delay codes ${esc(C.codes)} totalling ${C.th} min or less · ${S.nF?(S.nF<S.nP?'load factor = boarded (booked if missing)':'load factor = boarded'):'booking rate = bookings'} ÷ seats · baggage incidents = count ÷ departing ${S.brd?'boarded':'booked'} passengers × 1,000${smp.length?' · sample values disappear once real records are entered':''}`)}</span><span>© ac-note.com</span></footer>`;return P.k==='D'&&SDL.lang==='en'?srpDailyEn(h):h;}
function srpText(R){if(SDL.lang==='en'&&R.P.k==='D')return srpEnText(R);const S=R.S,S0=R.S0,P=R.P,C=R.C,st=R.st,cu=S.dsr.cur,L=[],dv=(v,v0,u)=>v==null||v0==null?'':` (${P.pv} 대비 ${trSgn(v-v0)}${u})`;
  L.push(`[${P.nm} 지점 보고] ${st} ${DB.stn[st]?DB.stn[st].n:''} · ${P.lab}(${P.sub})`);L.push(srpLead(R).replace(/<[^>]+>/g,''));L.push('');
  L.push('■ 핵심 지표');L.push(`- 운항: ${S.dep+S.arr}편(출발 ${S.dep} · 도착 ${S.arr} · 결항 ${S.cnl})`);
  L.push(`- ${R.lfLab}: ${trPct(S.lf)}%${dv(S.lf,S0.lf,'p')} · ${srpPassengers(S,false)}`);
  L.push(`- 지상 원인 정시율: ${trPct(S.otpG)}%(목표 ${C.tg}%) · 전체 정시율(${otL()}): ${trPct(S.otp15)}%${dv(S.otp15,S0.otp15,'p')}`);
  if(S.dsr.tot)L.push(`- 공항 판매(DSR): ${trMon(S.dsr.tot,cu)}${S0.dsr.tot?' ('+P.pv+' 대비 '+trSgn((S.dsr.tot/S0.dsr.tot-1)*100,0)+'%)':''} — ${dsrItems().filter(x=>S.dsr.I[x.id]).map(x=>`${x.nm} ${num(S.dsr.I[x.id][0])}건 ${trMon(S.dsr.I[x.id][1],cu)}`).join(', ')}`);
  L.push(`- 수하물 사고: ${S.bag}건${S.mbr!=null?'(1,000명당 '+S.mbr.toFixed(2)+')':''}${S.self!=null?' · 셀프 체크인 '+trPct(S.self,0)+'%':''}${S.nsr!=null?' · 노쇼율 '+trPct(S.nsr)+'%':''}`);
  const CA=Object.values(S.cause).sort((x,y)=>y.min-x.min);if(CA.length){L.push('');L.push(`■ 지연 원인(${otpMin()}분 이상 ${S.known-S.on15}편)`);CA.forEach(c=>L.push(`- ${c.g==='?'?'코드 미입력':DLYG[c.g][0]}: ${c.n}편 · ${c.min}분${c.resp?' (지점 책임)':''}`));}
  if(S.late.filter(x=>x.lateG).length){L.push(`- 지점 책임 ${C.th}분 초과 ${S.lateG}편: `+S.late.filter(x=>x.lateG).map(x=>`${dstr(x.d).slice(5)} ${x.l.fn} +${x.dl}분 ${trDcTxt(x.dc)}`).join(' / '));}
  L.push('');L.push('■ 비정상 · 특이 사항');if(S.irr.length)S.irr.forEach(x=>L.push(`- ${x.d.slice(5)} [${x.ty}] ${x.fn?x.fn.split(' ')[0]+' ':''}${(x.ct||'').replace(/\n/g,' ')}${x.act?' — '+x.act.replace(/\n/g,' '):''} (${x.stt||'진행 중'})`));else L.push('- 없음');
  if(R.dl.length){L.push('');L.push('■ 기한(지난 것 · 30일 안)');R.dl.slice(0,10).forEach(x=>L.push(`- ${x.dd<0?(-x.dd)+'일 지남':x.dd===0?'오늘':'D-'+x.dd} ${x.t} · ${x.date.slice(5)}`));}
  L.push('');L.push(`■ ${P.nx} 전망`);L.push(`- 출발 ${R.NX.n}편 · 예약률(현재) ${trPct(R.NX.lf,0)}%${R.NX.g?' · 단체 '+R.NX.g+'건 '+num(R.NX.gs)+'석':''}`);
  L.push('');L.push('■ 업무');L.push('- 완료: '+(R.done.join(', ')||'없음'));L.push(`- ${P.nx} 예정: `+(R.todo.join(', ')||'없음'));if(R.rec.req)L.push('- 본사 요청 · 메모: '+R.rec.req.replace(/\n/g,' / '));
  const smp=trSmpL(S),smp0=trSmpL(S0).filter(x=>!smp.includes(x));if(smp.length||smp0.length)L.push('');if(smp.length)L.push('※ 예시값 포함: '+smp.join(' · '));if(smp0.length)L.push(`※ 비교 기준(${P.pv})에 예시값 포함: ${smp0.join(' · ')} — 증감은 참고용`);return L.join('\n');}
function srpCsv(R){const S=R.S,st=R.st,q=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;},rows=[['날짜','편명','출발','도착','계획 출발','실제 출발','지연(분)','지연 코드','좌석','예약','탑승','소아','유아',R.lfLab+'(%)','노쇼','고쇼','셀프 체크인']];
  if(SDL.lang==='en'&&R.P.k==='D')rows[0]=['Date','Flight','From','To','STD','ATD','Delay (min)','Delay code','Seats','Booked','Boarded','Children','Infants',(i18nT(R.lfLab)||'Load factor')+' (%)','No-shows','Go-shows','Self check-in'];
  for(const x of S.rows){const p=x.p,lf=p.f!=null?p.f/x.seats*100:p.b!=null?p.b/x.seats*100:null;rows.push([dstr(x.d),x.l.fn,x.l.from,x.l.to,trClock(st,x.l.dep),x.atd!=null?trClock(st,x.atd):'',x.dl==null?'':x.dl,x.dc.map(c=>c[0]+(c[1]?'/'+c[1]:'')).join(' '),x.seats,p.b,p.f,p.fc,p.fi,lf==null?'':lf.toFixed(1),p.ns,p.gs,x.sc]);}
  return rows.map(r=>r.map(q).join(',')).join('\r\n');}
function trCss(pre){let s='';for(const sh of document.styleSheets){let rs;try{rs=sh.cssRules;}catch(e){continue;}for(const r of rs){const t=r.selectorText||'';if(t===':root'||(t.indexOf(pre)>=0&&t.indexOf('data-fz')<0))s+=r.cssText;}}return s;}
function trPrint(title,body,land){const w=window.open('','_blank');if(!w){noticeMsg('팝업이 막혀 인쇄 창을 열지 못했습니다.',1);return;}
  w.document.write(`<!DOCTYPE html><html lang="${tL('ko','en')}"><head><meta charset="utf-8"><title>${esc(title)}</title><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap" rel="stylesheet"><style>${trCss('.sr')}@page{size:A4 ${land?'landscape':'portrait'};margin:12mm}body{margin:0;background:#fff;font:13px/1.55 "IBM Plex Sans KR","Malgun Gothic",sans-serif;color:#17212d;word-break:keep-all;-webkit-print-color-adjust:exact;print-color-adjust:exact}.srp{box-shadow:none;border:0;max-width:none;padding:0;margin:0}.srdet>summary{list-style:none;font-weight:700;margin-top:14px}.srscr{overflow:visible}.srk,.srbox,.srev li,.srt tr,.sr3,.srks{break-inside:avoid}.srp h2{break-after:avoid}</style></head><body>${body}</body></html>`);w.document.close();w.focus();setTimeout(()=>{try{w.print();}catch(e){}},500);}
/* 지점 현황의 그 날짜로(바차트 기간 밖이면 기간을 옮김) */
function stnGoDay(st,day,dc){const n=dnum(day),a=dnum(u().start);if(n<=a||n>=a+u().days-1){u().start=dstr(n-1);if(u().days<3)u().days=3;$('dDate').value=u().start;$('dDays').value=u().days;dirty();refresh();}
  go('stn');if(DB.stn[st])$('stSel').value=st;ST.dc=null;ST.px=null;renderStn();if([...$('stDay').options].some(o=>o.value===day)){$('stDay').value=day;if(dc){u().stv='list';ST.dc=dc;}renderStn();if(dc){const b=document.querySelector(`[data-stdc="${dc}"]`);if(b)b.scrollIntoView({block:'center'});}}}
function srpOpen(){const sel=$('srpStn');const stn=Object.keys(DB.stn).sort((a,b)=>(DB.stn[b].kr||0)-(DB.stn[a].kr||0)||(a<b?-1:1));
  if(!SRP.st||!DB.stn[SRP.st])SRP.st=(myStn()||[])[0]||(DB.stn[todoStnDef()]?todoStnDef():'')||(DB.stn[$('stSel').value]?$('stSel').value:'')||stn[0]||'';
  sel.innerHTML=stn.map(s=>`<option value="${s}"${s===SRP.st?' selected':''}>${s} ${esc(DB.stn[s].n)}</option>`).join('');
  if(!SRP.d)SRP.d=dstr(dnum(today())-7);srpRender();}
function srpRender(){if($('pSrp').hidden)return;document.querySelectorAll('#srpK button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===SRP.k)));$('srpD').value=SRP.d;
  const R=SRP.R=srpBuild(SRP.st,SRP.k,SRP.d),op=$('srpDoc').querySelector('.srdet');$('srpLab').textContent=`${R.P.lab} · ${R.P.sub}`;
  $('srpDoc').innerHTML=srpHtml(R,{open:op&&op.open});}
function srpShift(k){const P=trPeriod(SRP.k,SRP.d);SRP.d=dstr(k<0?P.pa:P.na);srpRender();}
function srpWire(){$('srpStn').addEventListener('change',e=>{SRP.st=e.target.value;srpRender();});
  $('srpK').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const was=SRP.k;SRP.k=b.dataset.v;if(was!==SRP.k){const t=dnum(today());SRP.d=SRP.k==='D'?today():SRP.k==='W'?dstr(t-7):dstr(dnum(today().slice(0,8)+'01')-1);}srpRender();});
  $('srpD').addEventListener('change',e=>{if(e.target.value){SRP.d=e.target.value;srpRender();}});$('srpPv').onclick=()=>srpShift(-1);$('srpNx').onclick=()=>srpShift(1);
  $('srpPrint').onclick=()=>{const R=SRP.R;if(!R)return;const op=$('srpDoc').querySelector('.srdet');trPrint(`${SDL.lang==='en'&&R.P.k==='D'?'Daily station report':R.P.nm+' 지점 보고'} ${R.st} ${R.P.lab}`,`<main class="srp">${srpHtml(R,{print:1,open:op&&op.open})}</main>`);};
  $('srpCopy').onclick=async()=>{if(!SRP.R)return;const ok=await clip(srpText(SRP.R));noticeMsg(ok===false?'이 화면에서는 복사할 수 없습니다.':'보고문을 복사했습니다. 메일 · 메신저에 붙여 넣으세요.',ok===false?1:0);};
  $('srpCsv').onclick=()=>{const R=SRP.R;if(!R)return;try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+srpCsv(R)],{type:'text/csv;charset=utf-8'}));a.download=SDL.lang==='en'&&R.P.k==='D'?`StationReport_${R.st}_${dstr(R.P.a)}_Daily.csv`:dlNm(`지점보고_${R.st}_${dstr(R.P.a)}_${R.P.k==='D'?'일일':R.P.k==='W'?'주간':'월간'}.csv`);document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);}catch(e){}};
  $('srpDoc').addEventListener('click',e=>{const r=e.target.closest('[data-srday]');if(r&&SRP.R)stnGoDay(SRP.R.st,r.dataset.srday,r.dataset.srid||null);});
  $('srpDoc').addEventListener('change',e=>{if(e.target.id==='srpReq'&&SRP.R){stPut('srp',srpRecK(SRP.R),{req:e.target.value.trim()});SRP.R.rec.req=e.target.value.trim();noticeMsg('메모를 저장했습니다.');}});}
