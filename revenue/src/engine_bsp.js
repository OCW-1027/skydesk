/* SkyDesk Revenue — BSP 대조(v0.7): 여행사 판매 보고(BSP) 파일 ↔ 자사 항공권(PSS)을 항공권 번호로 대조
   결과 4종: 일치 / 금액 차이 / 발권 기록 확인 불가 / BSP 기록 없음. 파일 합계는 장부의 정산 회차 청구액과 맞춰 본다.
   파일은 이 데모의 간이 양식(CSV, 10개 열)이다 — IATA의 공식 규격(DISH의 HOT 파일)이 아니며, 실제 적용에는 공식 규격 변환기가 필요하다.
   기준 금액(우리 쪽): 항공권 총액, 계약 수수료율, 규정상 환불 · 변경 수수료 — 심사 규칙과 같은 기준을 쓴다. */
(function(G){
'use strict';
const RV=G.RV;const {AG,ENT,EI,CUR,dstr,dnum,ymOf,ymFirst,ymLast,hash,fxOf}=RV;
const BCOLS=['AgentCode','AgentName','TransactionType','TicketNumber','TransactionDate','Currency','DocumentAmount','CommissionAmount','NetAmount','FormOfPayment','RelatedTicketNumber'];
const BMARK='Liberaura Revenue 가상 자료',BCUR={BSPKR:0,BSPJP:1,BSPCN:2,BSPTH:3,ARC:4,BSPSG:5,BSPAU:6,BSPDE:7,BSPFR:7};
const BSPS=Object.keys(BCUR).filter(id=>EI[id]!=null),TYN={SALE:'발권',REFUND:'환불',FEE:'변경 수수료',VOID:'무효',EXCH:'교환 발권'},TYA={SALE:'SALE',TKTT:'SALE',발권:'SALE',REFUND:'REFUND',RFND:'REFUND',환불:'REFUND',FEE:'FEE',EMDS:'FEE',EMDA:'FEE',변경수수료:'FEE',VOID:'VOID',CANX:'VOID',CANN:'VOID',무효:'VOID',EXCH:'EXCH',교환발권:'EXCH',교환:'EXCH'};
/* 정산 주기: BSP는 월 4회(1 ~ 7일 / 8 ~ 15일 / 16 ~ 23일 / 24일 ~ 말일), ARC는 주 1회(월 ~ 일) — 장부의 정산 회차와 같은 기준 */
const wk=ent=>!!ent&&EI[ent]!=null&&ENT[EI[ent]].cyc==='W';
const perK=(key,ent)=>{if(wk(ent))return {key,w:1,from:key,to:key+6};const m=Math.floor(key/4),p=key%4,f=ymFirst(m);return {key,m,p,from:[f,f+7,f+15,f+23][p],to:[f+6,f+14,f+22,ymLast(m)][p]};};
const perOf=(day,ent)=>{if(wk(ent))return perK(day-((RV.dowOf(day)+6)%7),ent);const m=ymOf(day),dom=day-ymFirst(m)+1;return perK(m*4+(dom<=7?0:dom<=15?1:dom<=23?2:3),ent);};
/* 끝난 정산 주기 n개(최근 것부터) */
const pers=(D,ent,n)=>{const st=wk(ent)?7:1,c=perOf(D.T-1,ent),o=[];let k=c.to<=D.T-1?c.key:c.key-st;for(let j=0;j<n;j++,k-=st)o.push(perK(k,ent));return o;};
const lvOf=(c,m)=>{if(!c)return v=>v;const fx=fxOf(c,m),u=RV.MINU(c);return v=>Math.round(v/fx*u)/u;};
const tkOf=(D,i)=>{const dn=RV.docNo(D,i);return /^\d{3}-\d{10}$/.test(dn)?dn.replace('-',''):'';};
/* v0.14.1 — 무효(VOID) · 교환 발권(EXCH)
   무효: 대리점이 발권 당일 무효 처리한 항공권(이름 오기 등으로 다시 발권한 경우). 판매로 수신하지 않으므로 장부에는 없고 무효 기록만 남는다.
         가상 자료에서는 BSP 여행사 발권분의 약 1%에 「같은 날 무효 처리한 앞선 항공권」이 있었던 것으로 둔다(번호 990-29…, 다시 발권한 항공권 = i).
   교환 발권: 대리점에서 탑승일을 변경하면 새 항공권 번호(990-26…)로 다시 발행되고 원 항공권 번호가 함께 보고된다. 금액은 0(변경 수수료는 FEE 행) */
const isVd=(D,i)=>D.it[i]!==3&&AG[D.ag[i]].t==='B'&&hash(i*29+11)%89===0,voidTk=i=>'990'+String(2900000000+i),exTk=i=>'990'+String(2600000000+i);
/* 판매 관리 화면용: 기간 안의 무효 기록 · 교환 발권 */
function voidList(D,from,to,e){const out=[];for(let i=0;i<D.n;i++){const d=D.iss[i];if(d<from||d>to||(e!=null&&D.ent[i]!==e)||!isVd(D,i))continue;out.push({i,tk:voidTk(i),ag:D.ag[i],e:D.ent[i],day:d,gross:D.pd[i],cm:D.cm[i]});}return out;}
function exchList(D,from,to,e){const out=[];for(let i=0;i<D.n;i++){const d=D.cg[i];if(!d||d<from||d>to||(e!=null&&D.ent[i]!==e)||D.it[i]===3)continue;const tk=tkOf(D,i);if(!tk||AG[D.ag[i]].t!=='B')continue;out.push({i,tk:exTk(i),rel:tk,ag:D.ag[i],e:D.ent[i],day:d,fee:D.cgf[i],adc:D.adc[i]});}return out;}
/* 가상 사례(회차 1개): 자사에서는 무효인 항공권을 BSP가 발권으로 보고 → 그 회차의 입금이 그만큼 많다(입금 대조의 초과 입금 · ACM 대상).
   BSP 한국의 입금이 끝난 회차 가운데 최근에서 두 번째 회차, 그 안의 무효 기록 중 하나 */
function bspSeed(D){const hk=RV.holCur?RV.holCur():'';if(D._vs!==undefined&&D._vsK===hk)return D._vs;D._vsK=hk;D._vs=null;const ent='BSPKR',e=EI[ent];if(e==null)return null;const ps=pers(D,ent,8).filter(p=>RV.dueOf(e,p.to)<=D.T);      /* 입금 예정일은 영업일 보정(v0.18.0) — 휴무일 기준이 바뀌면 다시 고른다 */
  for(const P of ps.slice(1,4)){const v=voidList(D,P.from,P.to,e).filter(x=>x.gross-x.cm>0&&!D.hold[x.i]).sort((a,b)=>hash(a.i*7+3)-hash(b.i*7+3)||a.i-b.i)[0];if(v){D._vs={ent,key:P.key,i:v.i,tk:v.tk,net:v.gross-v.cm,gross:v.gross,cm:v.cm,day:v.day,ag:v.ag};break;}}
  return D._vs;}
const p2=n=>String(n).padStart(2,'0'),cell=v=>{v=String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;};
const amt=v=>{const neg=v<0,a=Math.abs(v),int=Math.floor(a+1e-9),fr=Math.round((a-int)*100);let s=String(int).replace(/\B(?=(\d{3})+$)/g,',');if(fr)s+='.'+p2(fr);return (neg?'-':'')+s;};

/* 우리 쪽 거래(PSS): 정산처 e의 [from, to] 발권 · 변경 수수료 · 환불. rep = 대리점이 보고한 금액(원), exp = 기준 금액(원) */
function bspTx(D,e,from,to){const out=[],fs=RV.audit(D),fm=new Map();for(const f of fs){let a=fm.get(f.i);if(!a){a=[];fm.set(f.i,a);}a.push(f);}
  const fa=(i,rules)=>(fm.get(i)||[]).filter(f=>rules.includes(f.rule));
  for(let i=0;i<D.n;i++){if(D.ent[i]!==e||D.it[i]===3)continue;const iss=D.iss[i],cg=D.cg[i],rf=D.rf[i];if(!((iss>=from&&iss<=to)||(cg&&cg>=from&&cg<=to)||(rf&&rf>=from&&rf<=to)))continue;
    const tk=tkOf(D,i);if(!tk)continue;const a=AG[D.ag[i]],nc=D.nc[i],cm=D.cm[i];let fAct=0;for(let k=0;k<nc;k++)fAct+=D.ff[k][i];
    if(iss>=from&&iss<=to){const tot=RV.dtot(D,i),ec=Math.round(fAct*(a.cm||0)/100),ecm=cm>ec?ec:cm,f=fa(i,['pay','comm']);
      out.push({ty:'SALE',i,tk,ag:D.ag[i],day:iss,gross:D.pd[i],cm,rep:D.pd[i]-cm,exp:Math.max(tot,D.pd[i])-ecm,f});}
    if(cg&&cg>=from&&cg<=to&&D.cgf[i]){const f=fa(i,['chg']);out.push({ty:'FEE',i,tk,ag:D.ag[i],day:cg,gross:D.cgf[i],cm:0,rep:D.cgf[i],exp:D.cgf[i]+f.reduce((s,x)=>s+x.amt,0),f});}
    if(rf&&rf>=from&&rf<=to){const k0=D.rfs[i]===1?0:RV.halfOf(D,i);let V=RV.adcRf(D,null,i),Tx=0,fr=0;for(let k=k0;k<nc;k++){V+=RV.cval(D,i,k);Tx+=D.tt[k][i];fr+=D.ff[k][i];}      // 변경한 구간을 환불하면 운임 차액도 돌려준다(v0.15.0)
      const P=D.rfp[i]+D.nsp[i],cr=cm&&fAct?Math.round(cm*fr/fAct):0,f=fa(i,['rf','ns']),rep=-(V+Tx-P-cr);out.push({ty:'REFUND',i,tk,ag:D.ag[i],day:rf,gross:-(V+Tx-P),cm:-cr,rep,exp:rep+f.reduce((s,x)=>s+x.amt,0),f});}
    if(cg&&cg>=from&&cg<=to&&a.t==='B'){const ad=D.adc[i],f=fa(i,['adc']);out.push({ty:'EXCH',i,tk:exTk(i),rel:tk,ag:D.ag[i],day:cg,gross:ad,cm:0,rep:ad,exp:ad+f.reduce((s,x)=>s+x.amt,0),f});}      // v0.15.0 — 교환 발권 행의 금액 = 추가로 받은 운임 차액
    if(iss>=from&&iss<=to&&isVd(D,i))out.push({ty:'VOID',i,tk:voidTk(i),ag:D.ag[i],day:iss,gross:0,cm:0,rep:0,exp:0,f:[],v:{gross:D.pd[i],cm}});}
  return out;}
/* 가상 BSP 파일: 보고 누락 3건(BSP 기록 없음)과 발권 기록이 없는 2건(발권 기록 확인 불가)을 넣는다.
   v0.14.1 — 무효 · 교환 발권 행을 함께 내보내고, 탑승한 항공권 1건을 무효로 보고한 행(무효 불일치), 가상 사례 회차에는 자사 무효 항공권을 발권으로 보고한 행 1건을 넣는다 */
function bspExport(D,ent,key){const e=EI[ent],P=perK(key,ent),c=BCUR[ent],tx=bspTx(D,e,P.from,P.to).sort((a,b)=>a.day-b.day||a.i-b.i),sales=tx.filter(x=>x.ty==='SALE');
  const omit=new Set(sales.slice().sort((a,b)=>hash(a.i*13+key)-hash(b.i*13+key)).slice(0,Math.min(3,Math.max(0,sales.length-5))).map(x=>x.i)),L=[];
  L.push('BSP:,'+ent,'Billing Period:,'+dstr(P.from)+' ~ '+dstr(P.to),'Remark:,'+cell(BMARK+'(벨라에어) — 간이 양식이며 IATA 공식 규격 파일이 아닙니다'),'',BCOLS.join(','));
  const line=(x,tk,g,cm,ty)=>{const lv=lvOf(c,ymOf(x.day)),a=AG[x.ag],G_=lv(g),C_=lv(cm);return [a.id,a.nm,ty||x.ty,tk,dstr(x.day),CUR[c],amt(G_),amt(C_),amt(Math.round((G_-C_)*100)/100),(hash(x.i)%10)<6?'CC':'CA',x.rel||''].map(cell).join(',');};
  const sd=bspSeed(D),vsI=sd&&sd.ent===ent&&sd.key===key?sd.i:-1,vdX=sales.filter(x=>!omit.has(x.i)&&!D.rf[x.i]&&!D.hold[x.i]&&D.dd[0][x.i]<D.T&&!x.f.length).sort((a,b)=>hash(a.i*17+key)-hash(b.i*17+key)||a.i-b.i)[0],vdI=vdX?vdX.i:-1;
  let n=0,extra=0,voids=0,exch=0,vs=0,vd=0;for(const x of tx){if(x.ty==='SALE'&&omit.has(x.i))continue;
    if(x.ty==='VOID'){if(x.i===vsI){L.push(line(x,x.tk,x.v.gross,x.v.cm,'SALE'));vs++;}else{L.push(line(x,x.tk,0,0));voids++;}n++;continue;}
    if(x.ty==='EXCH')exch++;
    if(x.ty==='SALE'&&x.i===vdI){L.push(line(x,x.tk,0,0,'VOID'));vd++;n++;continue;}
    L.push(line(x,x.tk,x.gross,x.cm));n++;
    if(extra<2&&x.ty==='SALE'&&n%Math.max(7,Math.floor(tx.length/3))===0){extra++;L.push(line(x,'9909'+String(100000000+hash(x.i*7+key)%899999999),Math.round(x.gross*.8/100)*100,Math.round(x.cm*.8)));n++;}}
  return {text:L.join('\r\n')+'\r\n',rows:n,omit:omit.size,extra,voids,exch,vs,vd,per:P};}

function csvRows(t){const R=[];let f=[],cur='',q=false;t=t.replace(/^﻿/,'');for(let i=0;i<t.length;i++){const ch=t[i];
  if(q){if(ch==='"'){if(t[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=ch;}
  else if(ch==='"'&&cur==='')q=true;else if(ch===','){f.push(cur);cur='';}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;f.push(cur);cur='';R.push(f);f=[];}else cur+=ch;}
  if(cur!==''||f.length){f.push(cur);R.push(f);}return R;}
const BSYN={ag:['agentcode','agencycode','대리점코드','대리점번호'],agn:['agentname','agencyname','대리점','대리점이름'],ty:['transactiontype','type','거래구분'],tk:['ticketnumber','documentnumber','항공권번호'],day:['transactiondate','issuedate','거래일','발권일'],
  cur:['currency','currencycode','통화'],amt:['documentamount','grossamount','총액','거래금액'],cm:['commissionamount','commission','수수료','판매수수료'],net:['netamount','netremit','순액','정산액'],fop:['formofpayment','fop','결제구분'],rel:['relatedticketnumber','relateddocumentnumber','originalticketnumber','원항공권번호','교환대상번호']};
const pNum=s=>{s=String(s||'').replace(/[,\s]/g,'');if(s==='')return 0;return /^-?\d+(\.\d+)?$/.test(s)?+s:NaN;};
/* 파일 읽기: 머리말(BSP · 정산 주기) + 열 이름 + 자료. 오류 행은 대조에서 제외 */
function bspParse(text){const R=csvRows(text),norm=RV.FEED.norm,B={meta:{ent:'',from:0,to:0,virtual:false,lines:0,skip:0,miss:[]},rows:[],iss:{}},issue=(k,r)=>{const x=B.iss[k]||(B.iss[k]={n:0,rows:[]});x.n++;if(x.rows.length<5)x.rows.push(r);};
  let hi=-1,map={};for(let r=0;r<Math.min(R.length,40);r++){const nm=R[r].map(norm);if(nm.filter(x=>Object.values(BSYN).some(s=>s.includes(x))).length>=4){hi=r;for(const k in BSYN){const j=nm.findIndex(x=>BSYN[k].includes(x));if(j>=0)map[k]=j;}break;}
    const c0=(R[r][0]||'').trim(),c1=(R[r][1]||'').trim();if(/^bsp/i.test(c0))B.meta.ent=c1.toUpperCase();if(/period|주기|기간/i.test(c0)){const m=c1.match(/(\d{4}-\d{2}-\d{2}).*?(\d{4}-\d{2}-\d{2})/);if(m){B.meta.from=dnum(m[1]);B.meta.to=dnum(m[2]);}}if(/(?:Liberaura|SkyDesk) Revenue 가상 자료/.test(c0+c1))B.meta.virtual=true;}
  if(hi<0)throw new Error('NOHEAD');B.meta.miss=['tk','ty','net'].filter(k=>map[k]==null);if(B.meta.miss.length)throw new Error('NOCOL');const seen=new Set(),ec=BCUR[B.meta.ent]!=null?CUR[BCUR[B.meta.ent]]:'';        // 정산 통화: 통화 열이 있으면 모든 행이 이 통화여야 한다
  for(let r=hi+1;r<R.length;r++){const f=R[r];if(!f.some(x=>x.trim()!==''))continue;B.meta.lines++;const g=k=>map[k]==null||map[k]>=f.length?'':f[map[k]].trim(),ln=r+1;
    const ty=TYA[g('ty').toUpperCase().replace(/\s/g,'')],tk0=g('tk')||(ty==='EXCH'?g('rel'):'');let bad='';      // 교환 발권은 항공권 번호 칸이 비어 있으면 원 항공권 번호로 맞춘다(R30-04)
    if(!tk0||!ty)bad='req';else if(/E\+\d+$/i.test(tk0))bad='sci';else if(!/^\d{13}$/.test(tk0.replace(/[-\s]/g,'')))bad='tkt';
    const net=pNum(g('net')),am=pNum(g('amt')),cm=pNum(g('cm'));if(!bad&&(isNaN(net)||isNaN(am)||isNaN(cm)))bad='num';const tk=tk0.replace(/[-\s]/g,'');
    if(!bad&&ec&&map.cur!=null&&g('cur').toUpperCase()!==ec)bad='cur';
    if(!bad){if(seen.has(tk+ty))bad='dup';else seen.add(tk+ty);}
    if(bad){issue(bad,ln);B.meta.skip++;continue;}
    const ds=g('day'),m=/^(\d{4})-(\d{2})-(\d{2})/.exec(ds);const rel=g('rel').replace(/[-\s]/g,'');B.rows.push(Object.assign({tk,ty,ag:g('ag'),agn:g('agn'),day:m?dnum(m[0]):0,cur:g('cur').toUpperCase(),amt:am,cm,net,fop:g('fop'),ln},/^\d{13}$/.test(rel)?{rel}:null));}
  B.v=2;B.meta.cc=map.cur!=null?1:0;return B;}
/* 이전 판(v0.8.2 이전)에서 읽어 저장한 객체: 통화 검사 없이 행을 받아 두었으므로 저장된 행의 통화 값으로 다시 검사한다(v0.8.4).
   통화 값이 있는 행이 하나라도 있으면 통화 열이 있던 파일 — 정산 통화와 다르거나 빈 행을 제외. 모든 행이 비어 있으면 통화 열 유무를 판별할 수 없으므로 재업로드 안내(curUnk) */
function bspUp(B){if(!B||B.v>=2)return B;const ec=BCUR[B.meta.ent]!=null?CUR[BCUR[B.meta.ent]]:'',any=B.rows.some(r=>r.cur),iss=JSON.parse(JSON.stringify(B.iss||{})),meta=Object.assign({},B.meta,{old:1,skip:B.meta.skip||0}),rows=[];
  for(const r of B.rows){if(ec&&any&&r.cur!==ec){const x=iss.cur||(iss.cur={n:0,rows:[]});x.n++;if(x.rows.length<5)x.rows.push(r.ln);meta.skip++;continue;}rows.push(r);}
  if(ec&&!any&&B.rows.length)meta.curUnk=1;return Object.assign({},B,{v:2,meta,rows,iss});}
const BISS={req:'항공권 번호 · 거래 구분 누락',sci:'항공권 번호가 지수 표기로 저장됨',tkt:'항공권 번호 형식 오류(13자리 숫자 아님)',num:'금액 형식 오류',dup:'중복 행',cur:'통화 불일치(해당 BSP의 정산 통화와 다르거나 통화 누락)'};

/* 대조: 파일 행 ↔ 우리 거래(항공권 번호 + 거래 구분). 차이 d = 기준 순액 − 보고 순액(현지 통화). d > 0 이면 대리점이 덜 정산한 것(ADM 대상) */
/* 외화 행의 환산 허용액(v0.8.5): 파일은 총액 · 수수료를 각각 통화 최소 단위로 반올림하고 순액 = 총액 − 수수료이므로 순액 오차는 최대 1단위(이전 0.5단위) */
const bspRowTol=(rate,u)=>rate/u;
function bspRecon(D,S,L,B){B=bspUp(B);const ent=B.meta.ent,e=EI[ent];if(e==null||BCUR[ent]==null)return {err:'ENT'};const c=BCUR[ent],u=RV.MINU(c),eps=.5/u;
  let from=B.meta.from,to=B.meta.to;if(!from||!to){from=1e9;to=0;for(const r of B.rows)if(r.day){if(r.day<from)from=r.day;if(r.day>to)to=r.day;}}
  const tx=bspTx(D,e,from,to),T=new Map(),TR=new Map();for(const x of tx){T.set(x.tk+x.ty,x);if(x.ty==='EXCH')TR.set(x.rel,x);}const out=[],sum={ok:0,amt:0,bo:0,oo:0,vd:0,vs:0,adm:0,acm:0,fileK:0,boK:0,ooK:0,vsK:0,heldK:0,heldN:0,tol:0};
  const fxd=day=>c?fxOf(c,ymOf(day||from)):1,hasV=B.rows.some(r=>r.ty==='VOID'),hasE=B.rows.some(r=>r.ty==='EXCH');
  for(const r of B.rows){let x=T.get(r.tk+r.ty);const kK=r.net*fxd(r.day);sum.fileK+=kK;if(c)sum.tol+=bspRowTol(fxd(r.day),u);
    /* 무효 · 교환 발권(v0.14.1) */
    if(r.ty==='VOID'){if(x){x.hit=1;if(Math.abs(r.net)<eps){sum.ok++;out.push({k:'ok',ty:'VOID',tk:r.tk,i:x.i,agn:AG[x.ag].nm,day:x.day,b:r.net,x:0,d:0,f:[]});}else{sum.amt++;if(r.net<0)sum.adm-=r.net;else sum.acm+=r.net;out.push({k:'amt',ty:'VOID',tk:r.tk,i:x.i,agn:AG[x.ag].nm,day:x.day,b:r.net,x:0,d:Math.round(-r.net*100)/100,f:[]});}continue;}
      const s0=T.get(r.tk+'SALE');        // BSP는 무효로 보고했으나 자사에는 유효한 발권 기록
      if(s0){s0.hit=1;const lv=lvOf(c,ymOf(s0.day)),ex=Math.round((lv(s0.gross)-lv(s0.cm))*100)/100,hd=RV.held(D,S,s0.i);let fl=0;for(let k=0;k<D.nc[s0.i];k++)if(RV.cst(D,S,s0.i,k)==='F')fl++;
        sum.vd++;if(!hd)sum.ooK+=s0.rep;if(fl)sum.adm+=ex;out.push({k:'vd',ty:'VOID',tk:r.tk,i:s0.i,agn:AG[s0.ag].nm,day:s0.day,b:r.net,x:ex,d:Math.round((ex-r.net)*100)/100,f:[],hd,fl});continue;}
      sum.bo++;sum.boK+=kK;out.push({k:'bo',ty:'VOID',tk:r.tk,agn:r.agn||r.ag,day:r.day,b:r.net,x:null,d:0,f:[]});continue;}
    if(r.ty==='EXCH'){if(!x)x=TR.get(r.rel||r.tk);if(x&&x.hit)x=null;      // 새 번호 → 원 번호(RelatedTicketNumber 또는 번호 칸의 원 번호) 순으로 연결(R30-04)
      if(!x){sum.bo++;sum.boK+=kK;out.push({k:'bo',ty:'EXCH',tk:r.tk,rel:r.rel,agn:r.agn||r.ag,day:r.day,b:r.net,x:null,d:0,f:[]});continue;}
      x.hit=1;const nt=r.tk!==x.tk&&r.tk!==x.rel?'tk':r.rel&&r.rel!==x.rel?'rel':'',/* 번호 불일치: tk = 번호 칸이 자사 새 번호 · 원 번호 어느 쪽도 아님, rel = 새 번호와 원 번호가 서로 다른 거래를 가리킴(R31-01) */lv=lvOf(c,ymOf(x.day)),ex=Math.round((lv(x.gross)+lv(x.exp-x.rep))*100)/100,d=Math.round((ex-r.net)*100)/100,hd=RV.held(D,S,x.i);if(hd){sum.heldN++;sum.heldK+=kK;}      // 기준 금액 = 받아야 할 운임 차액(v0.15.0)
      if(Math.abs(d)<eps&&!nt){sum.ok++;out.push({k:'ok',ty:'EXCH',tk:r.tk,rel:r.rel||x.rel,i:x.i,agn:AG[x.ag].nm,day:x.day,b:r.net,x:ex,d:0,f:[],hd});}
      else{sum.amt++;if(d>0)sum.adm+=d;else if(d<0)sum.acm-=d;out.push({k:'amt',ty:'EXCH',tk:r.tk,rel:r.rel||x.rel,xrel:x.rel,i:x.i,agn:AG[x.ag].nm,day:x.day,b:r.net,x:ex,d,f:x.f,nt,hd,fd:Math.round(lv(x.exp-x.rep)*100)/100});}continue;}
    if(!x&&r.ty==='SALE'){const v=T.get(r.tk+'VOID');        // 자사에서는 무효인 항공권을 BSP가 발권으로 보고 — 대리점이 초과 정산한 금액(ACM 대상)
      if(v&&!v.hit){v.hit=1;sum.vs++;sum.vsK+=kK;sum.acm+=r.net;out.push({k:'vs',ty:'SALE',tk:r.tk,i:v.i,agn:AG[v.ag].nm,day:v.day,b:r.net,x:0,d:Math.round(-r.net*100)/100,f:[],kK});continue;}}
    if(!x){sum.bo++;sum.boK+=kK;out.push({k:'bo',ty:r.ty,tk:r.tk,agn:r.agn||r.ag,day:r.day,b:r.net,x:null,d:0,f:[]});continue;}
    x.hit=1;const lv=lvOf(c,ymOf(x.day)),ex=Math.round((lv(x.gross)-lv(x.cm)+lv(x.exp-x.rep))*100)/100,d=Math.round((ex-r.net)*100)/100,hd=RV.held(D,S,x.i);if(hd){sum.heldN++;sum.heldK+=kK;}
    if(Math.abs(d)<eps){sum.ok++;out.push({k:'ok',ty:r.ty,tk:r.tk,i:x.i,agn:AG[x.ag].nm,day:x.day,b:r.net,x:ex,d:0,f:[],hd});}
    else{sum.amt++;if(d>0)sum.adm+=d;else sum.acm-=d;out.push({k:'amt',ty:r.ty,tk:r.tk,i:x.i,agn:AG[x.ag].nm,day:x.day,b:r.net,x:ex,d,f:x.f,hd,fd:Math.round(lv(x.exp-x.rep)*100)/100});}}
  /* 파일에 없는 우리 거래. 무효 · 교환 발권은 그 거래 구분을 보고하는 파일일 때만 「BSP 기록 없음」으로 본다(이전 10개 열 양식에는 없음) */
  for(const x of tx)if(!x.hit){if(x.ty==='VOID'){if(hasV){sum.oo++;out.push({k:'oo',ty:'VOID',tk:x.tk,i:x.i,agn:AG[x.ag].nm,day:x.day,b:0,x:0,d:0,f:[]});}continue;}
    if(x.ty==='EXCH'){if(hasE||x.rep){const lv=lvOf(c,ymOf(x.day)),b=Math.round(lv(x.gross)*100)/100,hd=RV.held(D,S,x.i);sum.oo++;if(!hd)sum.ooK+=x.rep;out.push({k:'oo',ty:'EXCH',tk:x.tk,rel:x.rel,i:x.i,agn:AG[x.ag].nm,day:x.day,b:0,x:b,d:b,f:[],hd});}continue;}
    const lv=lvOf(c,ymOf(x.day)),b=Math.round((lv(x.gross)-lv(x.cm))*100)/100,hd=RV.held(D,S,x.i);sum.oo++;if(!hd)sum.ooK+=x.rep;out.push({k:'oo',ty:x.ty,tk:x.tk,i:x.i,agn:AG[x.ag].nm,day:x.day,b:0,x:b,d:b,f:[],hd});}
  /* 장부 대조: 파일 합계 − 발권 기록 확인 불가 건 − 자사 무효 건(BSP 발권 보고) + BSP 기록 없음 건(무효로 보고된 자사 유효 건 포함) − 보류분 = 정산 회차 청구액 */
  const P=perOf(from,ent),whole=P.from===from&&P.to===to,bt=whole?L.batches.find(b=>b.id===ent+':'+P.key):null,calc=sum.fileK-sum.boK-sum.vsK+sum.ooK-sum.heldK,tol=Math.ceil(sum.tol+1);
  return {ent,cur:CUR[c],c,from,to,per:P,whole,rows:out,sum,skip:B.meta.skip,bt,tie:bt?{batch:bt.amt,calc,d:calc-bt.amt,tol,ok:Math.abs(calc-bt.amt)<=tol}:null};}
/* v0.14.1 — 금액 차이 건의 ADM 일괄 발행
   대상: 대리점이 덜 정산한 건(차이 > 0) 가운데 ① 차이가 심사 적발액으로 모두 설명되고 ② 그 적발이 모두 「대기」 상태의 ADM 대상인 건.
   제외: 적발 사유가 없는 건(none) · 차이가 적발액과 다른 건(part) · 이미 발행했거나 처리한 건(done) · 장부 보류 건(held) · 금액 확인이 필요한 건(unk) · 번호 불일치 교환 발권(nt, v0.16.1) */
function bspAdmPlan(D,S,R){const go=[],skip={none:0,part:0,done:0,held:0,unk:0,nt:0},all=new Map();for(const f of RV.admAll(D,S))all.set(f.id,f);const u=RV.MINU(R.c),tol=1/u+1e-9;let amt=0,fee=0,nf=0;
  for(const r of R.rows){if(r.k!=='amt'||!(r.d>0)||r.ty==='VOID')continue;if(r.nt){skip.nt++;continue;}      /* 번호 불일치 교환 발권은 거래 확인 전까지 발행하지 않음(R32-01) */if(r.hd){skip.held++;continue;}if(!r.f.length){skip.none++;continue;}
    if(Math.abs(r.d-r.fd)>tol){skip.part++;continue;}const fs=r.f.map(f=>all.get(f.id)||f);
    if(fs.some(f=>f.unk)){skip.unk++;continue;}if(!fs.every(f=>f.liable==='ADM'&&RV.admState(D,S,f).st==='new')){skip.done++;continue;}
    go.push({tk:r.tk,i:r.i,ty:r.ty,d:r.d,fs});for(const f of fs){amt+=f.amt;fee+=f.fee;nf++;}}
  return {go,skip,amt,fee,nf,n:go.length};}
function bspAdmIssue(D,S,R,u){const ur=RV.userOf(S,u);if(!ur||ur.unit!=null||ur.st!=='on'||RV.permOf(S,ur.role).audit<2)return {err:'PERM'};const P=bspAdmPlan(D,S,R);if(!P.n)return {err:'NONE'};
  const o=S.ops||(S.ops={}),bx=o.badm||(o.badm={}),key=R.ent+'|'+R.from;for(const g of P.go)for(const f of g.fs){RV.admSet(D,S,f,'issued');bx[f.id]={k:key,day:D.T,u};}
  return {ok:1,n:P.n,nf:P.nf,amt:P.amt,fee:P.fee};}
Object.assign(RV,{bspSeed,voidList,exchList,exchNo:i=>'990-'+String(2600000000+i),voidNo:i=>'990-'+String(2900000000+i),bspAdmPlan,bspAdmIssue,csvRows,bspTx,bspExport,bspParse,bspUp,bspRowTol,bspRecon,bspPerOf:perOf,bspPerK:perK,bspPers:pers,BSP:{BCOLS,BCUR,BSPS,TYN,BISS,BMARK}});
})(typeof window!=='undefined'?window:globalThis);
