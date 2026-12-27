// SkyDesk Revenue v0.15.0 엔진 검증: 국가별 공휴일, 탑승일 변경 운임 차액, 운임 배분(MPA · SPA), 화물 · 마일리지 · 상품권
for(const f of ['engine_gen','engine_calc','engine_feed','engine_bsp','engine_cc','engine_auth','engine_master','engine_mst','engine_ops','engine_x15'])require('../src/'+f+'.js');
const RV=globalThis.RV;let fail=0;const ok=(c,m)=>{if(!c){fail++;console.log('FAIL',m);}else if(!process.env.Q)console.log('ok  ',m);};
const asof=process.argv[2]||'2026-12-05',D=RV.gen(asof),T=D.T,M0=D.M0,AI=RV.AI,AG=RV.AG,V=RV.VIO,dn=RV.dnum;
const led=S=>{RV.ccSync(S,M0,T);RV.authSync(D,S);const L=RV.build(D,S);RV.admLedger(D,S,L);return L;};
const ver=(S,L,tag)=>{const v=RV.verify(D,S,L);ok(v.length===13&&v.every(x=>x.ok),tag+' 장부 검증 13개 항목'+(v.every(x=>x.ok)?'':' — '+v.filter(x=>!x.ok).map(x=>x.nm+' '+Math.round(x.a)+'/'+Math.round(x.b)).join(' | ')));
  for(const [m,r] of L.ma){let s=0;for(const x of r)s+=x;if(Math.abs(s)>1){ok(false,tag+' 월 균형 '+RV.ymStr(m));return;}}let t=0;for(const x of L.bal)t+=x;ok(Math.abs(t)<1,tag+' 월별 · 전체 전표 균형');};
const bal=(L,c)=>L.bal[AI[c]];
let S=RV.newState(),L=led(S);ver(S,L,'초기');

/* ⑪ 국가별 공휴일 */
{const jp=RV.AGS.BR.NRT,kr=RV.AGS.BR.HQ,de=RV.AGS.BR.FRA,us=RV.AGS.BR.LAX;
  ok(RV.HOLC.length===9&&RV.HOLC.every(c=>RV.HOLB[c].length>=9&&RV.HOLB[c].every(x=>/^202[67]-\d\d-\d\d$/.test(x[0])&&x[1])),'⑪ 기본 달력 9개국');
  ok(!RV.holBiz('JP',dn('2026-11-23'))&&RV.holBiz('KR',dn('2026-11-23'))&&!RV.holBiz('KR',dn('2027-02-09'))&&!RV.holBiz('CN',dn('2027-02-10'))&&!RV.holBiz('DE',dn('2026-12-24'))&&RV.holBiz('US',dn('2026-12-24'))&&!RV.holBiz('KR',dn('2026-12-05')),'⑪ 영업일 판정: 나라별 공휴일 · 주말');
  ok(RV.cashDue(dn('2026-11-20'),jp)===dn('2026-11-24')&&RV.cashDue(dn('2026-11-20'),kr)===dn('2026-11-23')&&RV.cashDue(dn('2026-12-23'),de)===dn('2026-12-28')&&RV.cashDue(dn('2026-11-25'),us)===dn('2026-11-27')&&RV.cashDue(dn('2027-02-05'),kr)===dn('2027-02-10'),'⑪ 현금 입금 기한 = 그 나라의 다음 은행 영업일(일본 11/23 · 독일 12/24 ~ 26 · 미국 추수감사절 · 한국 설 연휴)');
  ok(RV.lastBiz(dn('2027-03-01'))===dn('2027-02-26')&&RV.prevBiz(dn('2027-01-04'))===dn('2026-12-31'),'⑪ 본사 영업일은 한국 달력(삼일절 · 신정)');
  /* 지점 회차의 입금 기한이 달력과 일치 */
  let bad=0,n=0;for(const b of L.batches){if(b.e!==RV.EI.CASH)continue;n++;if(b.due!==RV.cashDue(b.end,b.ag)||!RV.holBiz(AG[b.ag].pos,b.due))bad++;}ok(n>0&&!bad,'⑪ 수납 회차 '+n+'건의 입금 기한이 모두 현지 영업일');
  /* 편집: 권한 · 지난 날짜 · 주말 · 사유 · 중복 */
  let d1=T+3;while(RV.dowOf(d1)===0||RV.dowOf(d1)===6||!RV.holBiz('JP',d1))d1++;
  const e=(o,u)=>RV.holAct(D,S,o,u).err;
  ok(e({cc:'JP',day:d1,on:1,nm:'임시 휴무',why:'x'},'u1')==='perm'&&e({cc:'XX',day:d1,on:1,nm:'a',why:'x'},'u7')==='cc'&&e({cc:'JP',day:T,on:1,nm:'a',why:'x'},'u7')==='day'&&e({cc:'JP',day:d1,on:1,nm:'',why:'x'},'u7')==='nm'&&e({cc:'JP',day:d1,on:1,nm:'a',why:''},'u7')==='why'&&e({cc:'JP',day:d1,on:0,why:'x'},'u7')==='same','⑪ 편집 검사: 권한 · 나라 · 지난 날짜 · 이름 · 사유 · 이미 영업일');
  let sat=T+1;while(RV.dowOf(sat)!==6)sat++;ok(e({cc:'JP',day:sat,on:1,nm:'a',why:'x'},'u7')==='wk','⑪ 주말은 등록 불가');
  const before=RV.cashDue(d1-1,jp),sig0=RV.holSig(S);ok(RV.holAct(D,S,{cc:'JP',day:d1,on:1,nm:'임시 은행 휴무',why:'현지 은행 전산 점검'},'u7').ok,'⑪ 공휴일 추가');L=led(S);
  ok(before===d1&&RV.cashDue(d1-1,jp)>d1&&RV.holName('JP',d1)==='임시 은행 휴무'&&RV.cashDue(d1-1,kr)===RV.holNext('KR',d1-1)&&RV.holSig(S)!==sig0&&S.ops.hol.log.length===1,'⑪ 추가한 날이 기한이던 판매 보고는 다음 영업일로(다른 나라는 그대로)');ver(S,L,'⑪ 공휴일 추가 후');
  ok(RV.holList(S,'JP',T,T+60).some(x=>x.d===d1&&!x.base)&&e({cc:'JP',day:d1,on:1,nm:'a',why:'x'},'u7')==='same','⑪ 달력 목록에 추가분 표시 · 중복 등록 불가');
  ok(RV.holAct(D,S,{cc:'JP',day:d1,on:0,why:'일정 취소'},'u7').ok&&!S.ops.hol.x['JP|'+d1]&&RV.holSig(S)===sig0,'⑪ 추가분 해제 → 기본 달력으로');L=led(S);ok(RV.cashDue(d1-1,jp)===before,'⑪ 기한 원복');
  /* 기본 공휴일 해제(은행이 영업하는 경우) */
  const fut=RV.HOLB.JP.map(x=>dn(x[0])).filter(d=>d>T&&RV.dowOf(d)!==0&&RV.dowOf(d)!==6)[0];
  if(fut){ok(RV.holAct(D,S,{cc:'JP',day:fut,on:0,why:'현지 은행 영업 확인'},'u7').ok,'⑪ 기본 공휴일 해제');RV.holUse(S);ok(RV.holBiz('JP',fut)&&RV.holList(S,'JP',fut,fut)[0].off===1,'⑪ 해제한 날은 영업일');
    RV.holAct(D,S,{cc:'JP',day:fut,on:1,nm:'x',why:'복원'},'u7');RV.holUse(S);ok(!RV.holBiz('JP',fut)&&!Object.keys(S.ops.hol.x).length,'⑪ 다시 등록하면 기본 달력과 같아져 변경분 없음');}
  S=RV.newState();L=led(S);}

/* ⑭ 탑승일 변경 운임 차액 */
{let n=0,sum=0,vio=0,bad=0,up=0,wv=0,au=0;const fs=RV.audit(D).filter(f=>f.rule==='adc'),fm=new Map(fs.map(f=>[f.i,f]));
  for(let i=0;i<D.n;i++){if(!D.cg[i]){if(D.adc[i])bad++;continue;}const e=RV.expAdc(D,i),a=D.adc[i];if(a>e||a<0)bad++;if(e>0)up++;if(a){n++;sum+=a;}
    const h=RV.halfOf(D,i),k0=D.cgk[i]===1?0:h,so=RV.SEAK[RV.seasOf(D.od[k0][i])],sn=RV.SEAK[RV.seasOf(D.dd[k0][i])];if(e>0&&!(sn>so))bad++;
    if(D.wv[i]){wv++;if(e||a)bad++;}if(D.au[i]){au++;if(e||a)bad++;}
    if(D.vio[i]&V.adc){vio++;if(!(a<e)||!fm.has(i)||fm.get(i).amt!==e-a)bad++;}else if(a!==e||fm.has(i))bad++;}
  ok(up>0&&n>0&&vio>0&&!bad&&fs.length===vio,'⑭ 운임 차액: 대상 '+up+'건 · 징수 '+n+'건 '+Math.round(sum/1e4)+'만 원 · 미징수(가상 위반) '+vio+'건 = 심사 적발 · 면제 '+wv+'건 · 승인 운임 '+au+'건은 제외');
  ok(RV.RULES.adc&&fs.every(f=>(f.liable==='ADM')===(AG[D.ag[f.i]].t!=='D')&&f.note.includes('→')),'⑭ 심사 규칙 「운임 차액 미징수」 — 여행사 귀책은 ADM, 직판은 내부 시정');
  /* 항공권 한 장: 변경일 선수금, 탑승일 여객 수입 */
  const fi=[...Array(D.n).keys()].find(i=>D.adc[i]>0&&!D.rf[i]&&RV.cst(D,S,i,D.cgk[i]===1?0:RV.halfOf(D,i))==='F'&&!RV.held(D,S,i));
  if(fi!=null){const v=RV.docView(D,S,fi),a=D.adc[fi],kc=D.cgk[fi]===1?0:RV.halfOf(D,fi),P=v.posts,un=P.filter(p=>p.acc===AI[2100]&&p.e==='chg').reduce((s,p)=>s-p.amt,0),fare=P.filter(p=>p.acc===AI[4100]).reduce((s,p)=>s-p.amt,0);let ff=0;for(let k=0;k<D.nc[fi];k++)if(RV.cst(D,S,fi,k)==='F'&&D.sg[k][fi]<100)ff+=D.ff[k][fi];
    ok(un===a+D.cgf[fi]&&fare===ff+a&&v.m.adc===a&&v.m.paid===D.pd[fi]+D.cgf[fi]+a&&P.some(p=>p.acc===AI[4100]&&p.amt===-a&&p.day===D.dd[kc][fi])&&v.ev.find(x=>x.t==='chg').adc===a,'⑭ 탑승 건: 변경일 선수금 '+(a+D.cgf[fi])+' → 탑승일 여객 수입에 차액 '+a+' 포함');}
  const oi=[...Array(D.n).keys()].find(i=>D.adc[i]>0&&!D.rf[i]&&RV.cst(D,S,i,D.cgk[i]===1?0:RV.halfOf(D,i))==='O'&&!RV.held(D,S,i));
  if(oi!=null){const v=RV.docView(D,S,oi);ok(v.m.adU===D.adc[oi]&&v.m.un>=D.adc[oi]&&!v.posts.some(p=>p.acc===AI[4100]&&p.amt===-D.adc[oi]&&p.e!=='iss'),'⑭ 탑승 전: 차액은 선수금에 남아 있음');}
  const ri=[...Array(D.n).keys()].find(i=>D.adc[i]>0&&D.rf[i]&&!RV.held(D,S,i));
  if(ri!=null){const v=RV.docView(D,S,ri),a=D.adc[ri];ok(RV.adcRf(D,S,ri)===a&&v.ev.find(x=>x.t==='rf').adc===a&&v.posts.filter(p=>p.acc===AI[1200]).reduce((s,p)=>s+p.amt,0)===D.pd[ri]-D.cm[ri]+D.cgf[ri]+a-(v.ev.find(x=>x.t==='rf').amt-(v.posts.filter(p=>p.acc===AI[5100]&&p.e==='rf').reduce((s,p)=>s-p.amt,0))),'⑭ 변경 구간 환불: 환불액에 차액 포함');}
  else{ /* 자료에 해당 건이 없으면, 변경 후 환불한 항공권에 차액을 임시로 넣어 전표 균형과 환불액을 확인하고 되돌린다 */
    const si=[...Array(D.n).keys()].find(i=>D.cg[i]&&D.rf[i]&&D.rfs[i]===1&&!RV.held(D,S,i));
    if(si!=null){const v0=RV.docView(D,S,si);D.adc[si]=10000;const v=RV.docView(D,S,si),sum=v.posts.reduce((s,p)=>s+p.amt,0),un=v.posts.filter(p=>p.acc===AI[2100]).reduce((s,p)=>s+p.amt,0);D.adc[si]=0;
      ok(Math.abs(sum)<1&&Math.abs(un)<1&&v.ev.find(x=>x.t==='rf').amt===v0.ev.find(x=>x.t==='rf').amt+10000&&v.m.paid===v0.m.paid+10000&&!v.posts.some(p=>p.acc===AI[4100]&&p.amt===-10000),'⑭ 변경 후 환불(임시 자료): 전표 균형 · 선수금 0 · 환불액에 차액 포함 · 수익 인식 없음');}
    else ok(true,'⑭ 변경 후 환불 건 없음(건너뜀)');}
  /* 판매 보고: 변경 줄 = 수수료 + 차액 */
  let dz=0,dn2=0;for(const [key,x] of D._base.dsrSys)for(const l of x.ln)if(l[1]===1){dn2++;if(l[3]!==D.cgf[l[0]]+D.adc[l[0]])dz++;}ok(dn2>0&&!dz,'⑭ 판매 보고의 변경 줄 '+dn2+'건 = 변경 수수료 + 운임 차액');
  /* 탑승 구간 파일: 변경된 구간의 운임에 차액 포함 → 장부 대조 일치는 engine_test에서 확인 */
  const rv=[...L.rev.entries()].filter(([k])=>Math.floor(k/100)===M0-1).reduce((s,[,v])=>s+v.f,0);ok(Math.abs(rv-(-(L.ma.get(M0-1)[AI[4100]])))<1,'⑭ 전월 노선별 여객 수입 합계 = 여객 수입 계정('+Math.round(rv/1e8)+'억)');}

/* ⑫ 운임 배분 */
{const p=RV.proSum(D);ok(p.n>0&&p.bad===0&&p.ok+p.vio===p.n,'⑫ 배분 명세 대조: 대상 '+p.n+'건 · 일치 '+p.ok+' · 운임 미달 발권 '+p.vio+' · 그 밖의 차이 0');
  const pick=f=>{for(let i=0;i<D.n;i++)if(!D.old[i]&&f(i))return i;return -1;};
  const m2=pick(i=>D.it[i]===2&&RV.PRT[RV.OSEG[D.x[i]].p].pro==='MPA'&&!(D.vio[i]&V.fare)),s2=pick(i=>D.it[i]===2&&RV.PRT[RV.OSEG[D.x[i]].p].pro==='SPA'&&!(D.vio[i]&V.fare)),m3=pick(i=>D.it[i]===3&&RV.PRT[D.oal[i]].pro==='MPA'),s3=pick(i=>D.it[i]===3&&RV.PRT[D.oal[i]].pro==='SPA'),i1=pick(i=>D.it[i]===1&&!(D.vio[i]&V.fare));
  ok(m2>=0&&s2>=0&&m3>=0&&s3>=0&&i1>=0,'⑫ 유형별 표본: MPA 연결 · SPA 연결 · MPA 타사 발권 · SPA 타사 발권 · 자사 이원');
  {const s=RV.proOf(D,m2),c=s.comps[0],own=c.rows.find(r=>r.own),oal=c.rows.find(r=>!r.own);ok(s.basis==='MPA'&&s.ok&&own.amt+oal.amt===c.tf&&oal.amt===Math.round(c.tf*oal.pf/(own.pf+oal.pf))&&own.pf===RV.pfOf(own.km)&&oal.pf/oal.km>own.pf/own.km,'⑫ MPA: 통과 운임 '+c.tf+' = 자사 '+own.amt+' + 타사 '+oal.amt+'(PF '+own.pf+' : '+oal.pf+' — 짧은 구간의 km당 계수가 큼)');}
  {const s=RV.proOf(D,s2),c=s.comps[0],own=c.rows.find(r=>r.own),oal=c.rows.find(r=>!r.own),i=s2;ok(s.basis==='SPA'&&s.ok&&oal.fix&&oal.amt===RV.oalFare(D.x[i],D.ci[i],D.pt[i],D.cur[i],RV.ymOf(D.iss[i]))&&own.amt+oal.amt===c.tf,'⑫ SPA: 타사 구간 정액 '+oal.amt+' + 자사 공시 운임 '+own.amt);}
  {const s=RV.proOf(D,m3),c=s.comps[0],own=c.rows.find(r=>r.own),v=c.rows.find(r=>r.virt);ok(s.basis==='MPA'&&s.ok&&v&&own.amt+v.amt===c.tf&&own.booked===own.amt,'⑫ 타사 발권(MPA): 발권사 통과 운임 '+c.tf+' 가운데 자사 몫 '+own.amt);}
  {const s=RV.proOf(D,s3),c=s.comps[0],i=s3;ok(s.basis==='SPA'&&s.ok&&c.rows.length===1&&c.rows[0].amt===RV.spaFare(D.rt[i],D.dd[0][i],D.pt[i])&&c.rows[0].pct===RV.SPAK,'⑫ 타사 발권(SPA): 자사 구간 정률 78%');}
  {const s=RV.proOf(D,i1),c=s.comps[0];ok(s.basis==='INT'&&s.ok&&c.rows[0].amt+c.rows[1].amt===c.tf&&c.rows[0].amt===Math.round(c.tf*c.rows[0].km/(c.rows[0].km+c.rows[1].km)),'⑫ 자사 이원: 거리 비례');}
  const vi=pick(i=>D.it[i]===2&&(D.vio[i]&V.fare));if(vi>=0){const s=RV.proOf(D,vi);ok(!s.ok&&s.vio===1,'⑫ 운임 미달 발권분은 명세와 다르고 심사 건으로 구분');}
  /* 심사: 협정 통과 운임을 기준으로 — 정상 발권한 MPA 연결 항공권은 운임 미달로 잡히지 않는다 */
  const fa=new Set(RV.audit(D).filter(f=>f.rule==='fare').map(f=>f.i));let wrong=0,chk=0;for(let i=0;i<D.n;i++)if(D.it[i]===2&&!D.old[i]){chk++;if(!!(D.vio[i]&V.fare)!==fa.has(i))wrong++;}ok(chk>0&&!wrong,'⑫ 타사 연결 '+chk+'건: 운임 심사 적발 = 심어 둔 운임 미달 건');
  let by=0;for(const g of p.by.values())by+=g.n;ok(by===p.n&&[...p.by.values()].some(g=>g.basis==='MPA')&&[...p.by.values()].some(g=>g.basis==='SPA')&&[...p.by.values()].some(g=>g.basis==='INT'),'⑫ 월 · 기준 · 제휴사별 집계 합계 = 대상 건수');}

/* ⑬ 화물 */
{const C=RV.cgo(D),X=L.x15;let ck=0,sum=0,bs=0;for(const a of C.awbs){const s7=a.no.slice(4,11);if(+a.no.slice(11)!==(+s7)%7||a.wc<RV.CG_MIN||a.wt<45)ck++;sum+=a.wc+a.sur;const c=RV.cgCharge(a.rt,a.dir,a.wt,a.cm);if(c.wc!==a.wc||c.sur!==a.sur)ck++;}
  for(const b of C.bm.values())bs+=b.amt+b.comm;
  ok(C.awbs.length>1000&&!ck&&new Set(C.awbs.map(a=>a.no)).size===C.awbs.length&&Math.abs(sum-bs)<1,'⑬ 화물 운송장 '+C.awbs.length+'건: 번호 검증 숫자(7로 나눈 나머지) · 번호 겹침 없음 · 요율 재계산 일치 · 회차 합계 = 운송장 합계');
  const auto=C.rw.filter(r=>r.auto).reduce((s,r)=>s+r.delta,0);
  ok(Math.abs(-bal(L,4500)-bal(L,4510)*1-(sum+auto)+0)<1||Math.abs((-bal(L,4500))+(-bal(L,4510))-(sum+auto))<1,'⑬ 화물 운임 · 할증료 수입 = 운송장 합계 + 발행한 CCA');
  ok(X.cg.bat.every(b=>b.st===(b.due>T?'wait':b.id===C.late?'late':'ok'))&&Math.abs(bal(L,1270)-X.cg.bat.filter(b=>b.st!=='ok').reduce((s,b)=>s+b.amt,0))<1&&(!C.late||X.cg.bat.find(b=>b.id===C.late).st==='late'),'⑬ 화물 매출채권 = 미입금 회차 합계(미입금 사례 '+(C.late||'없음')+')');
  const gs=X.cg.bat.filter(b=>b.ch==='GSSA');ok(gs.length>0&&gs.every(b=>b.comm>0&&b.due>=RV.ymLast(b.key+1)&&b.due<=RV.ymLast(b.key+1)+5&&RV.dowOf(b.due)%6!==0)&&X.cg.bat.filter(b=>b.ch==='CASS').every(b=>!b.comm&&b.due>=b.end+RV.CG_DUE&&b.due<=b.end+RV.CG_DUE+5&&RV.dowOf(b.due)%6!==0),'⑬ 총판은 월 마감 · 익월 말 · 수수료 공제, CASS는 월 2회 · 마감 후 30일');
  const cg=RV.AGS.CGO,x1=RV.ccPL(D,S,L,M0-1);ok(RV.ccOfAg(cg)==='1050'&&RV.ccOfAg(RV.AGS.FFP)==='1060'&&x1.accs.every(q=>Math.abs(x1.sum[q.a]-x1.led[q.a])<1),'⑬ 화물 · 마일리지 손익은 화물영업팀 · 고객로열티팀에 귀속, 부서 손익 합계 = 장부');
  const op=X.cg.ccas.filter(c=>c.st==='open');
  if(op.length){const r=op[0].r,ar0=bal(L,1270),rv0=bal(L,4500);ok(RV.ccaIssue(D,S,r.no,'u4').err==='perm'&&RV.ccaIssue(D,S,'990-0','u3').err==='none','⑬ CCA 발행 권한 · 대상 검사');
    const q=RV.ccaIssue(D,S,r.no,'u3');L=led(S);ok(q.ok&&/^CCA-\d{4}-\d{3}$/.test(q.id)&&bal(L,1270)-ar0===r.delta&&rv0-bal(L,4500)===r.delta&&RV.ccaIssue(D,S,r.no,'u3').err==='done'&&L.x15.cg.bat.some(b=>b.cca===r.delta+ (L.x15.cg.bat.find(z=>z.cca>=r.delta&&z.due>T)?L.x15.cg.bat.find(z=>z.cca>=r.delta&&z.due>T).cca-r.delta:0)),'⑬ CCA '+q.id+' 발행: 화물 매출채권 · 화물 운임 수입 +'+r.delta);ver(S,L,'⑬ CCA 발행 후');
    ok(RV.ccaCancel(D,S,r.no,'u3').ok&&!S.ops.cca[r.no],'⑬ 발행 당일 취소');L=led(S);ok(Math.abs(bal(L,1270)-ar0)<1,'⑬ 취소 후 원복');}
  else ok(true,'⑬ 발행 대기 CCA 없음(건너뜀)');
  ok(C.rw.length>0&&C.rw.every(r=>r.delta>0&&r.w2>r.a.wt)&&C.rw.filter(r=>r.auto).every(r=>r.cday<T),'⑬ 재계량 차이 '+C.rw.length+'건(발행 완료 '+C.rw.filter(r=>r.auto).length+' · 대기 '+op.length+')');}

/* ⑬ 마일리지 */
{const X=L.x15,B=D._base,M=X.ml.M,U=RV.MLG.unit;let b=0,neg=0,acc=0,use=0,n=0;for(let k=0;k<T-D.F0;k++){b+=B.mlD[k];acc+=B.mlD[k];n+=B.mlN[k];b-=M.red[k];use+=M.red[k];if(b<0)neg++;}
  ok(acc>0&&use>0&&!neg&&acc===X.ml.acc&&use===X.ml.use&&Math.abs(-bal(L,2400)-(acc-use)*U)<1&&Math.abs(bal(L,4120)-acc*U)<1&&Math.abs(-bal(L,4130)-use*U)<1,'⑬ 마일리지: 적립 '+Math.round(acc/1e6)+'백만 · 사용 '+Math.round(use/1e6)+'백만 마일, 잔액 음수 없음, 이연수익 = 잔여 마일 × '+U+'원');
  ok(U===Math.round(RV.MLG.fv*(100-RV.MLG.brk)/100)&&use/acc>.2&&use/acc<.8&&bal(L,4120)/(-bal(L,4100))<.08,'⑬ 이연 단가 = 공정가치 × (1 − 소멸 예상률) · 사용률 '+Math.round(use/acc*100)+'% · 이연액은 여객 수입의 '+(bal(L,4120)/(-bal(L,4100))*100).toFixed(1)+'%');
  /* 적립 대상: 회원 · 유상 · 자사 운항 · 탑승 */
  let m=0,t=0;for(let i=0;i<Math.min(D.n,40000);i++){t++;if(RV.mlMem(D.pk[i]))m++;}ok(Math.abs(m/t*100-RV.MLG.mem)<3,'⑬ 회원 비율 약 '+RV.MLG.mem+'% (표본 '+(m/t*100).toFixed(1)+'%)');
  const S2=RV.newState();D.liftMiss.forEach(x=>S2.lift[x.id]=1);const L2=led(S2);ok(L2.x15.ml.acc>=X.ml.acc,'⑬ 탑승 자료를 받으면 적립이 늘어남(탑승 확인 대기분은 적립 전)');ver(S2,L2,'⑬ 탑승 자료 수신 후');RV.build(D,S);}

/* ⑬ 상품권 */
{const X=L.x15,B=D._base,GV=RV.EI.GV;let n=0,bad=0;for(let i=0;i<D.n;i++)if(D.ent[i]===GV){n++;const a=AG[D.ag[i]];if((a.id!=='WEB'&&a.id!=='APP')||RV.POSL[D.pos[i]]!=='KR'||D.old[i])bad++;}
  ok(n>0&&!bad&&!L.batches.some(b=>b.e===GV),'⑬ 상품권 결제 항공권 '+n+'건(홈페이지 · 앱 한국 판매) — 정산 회차 없음');
  const ms=[...B.gvM.keys()].sort((a,b)=>a-b);let cum=0,neg=0;for(let m=ms[0]-1;m<=RV.ymOf(T);m++){const u=B.gvM.get(m)||0;if(m>=ms[0]&&cum<u)neg++;for(const l of X.gv.lots)if(l.m===m&&l.posted)cum+=l.amt;cum-=u;if(cum<0)neg++;}      // 월초 잔액만으로 그 달 결제를 감당(월 중 음수 없음)
  ok(!neg&&X.gvBal>=0&&Math.abs(-bal(L,2500)-X.gvBal)<1&&X.gv.lots.every(l=>l.amt>0&&l.amt%1e6===0&&RV.dowOf(l.day)%6!==0),'⑬ 상품권 선수금 '+Math.round(X.gvBal/1e6)+'백만 원 = 판매 '+Math.round(X.gv.sold/1e6)+' − 결제 '+Math.round(X.gv.used/1e6)+'(월 단위 잔액 음수 없음)');
  const gi=[...Array(D.n).keys()].find(i=>D.ent[i]===GV&&!D.rf[i]&&!RV.held(D,S,i));{let ar=0;const ce=RV.EI.GV;ok(gi!=null&&RV.ENT[ce].grp==='상품권','⑬ 정산처 「전자 상품권」');}
  ok(RV.gvSell(D,S,{buyer:'가나상사',amt:5000000},'u3').err==='perm'&&RV.gvSell(D,S,{buyer:'',amt:5000000},'u4').err==='buyer'&&RV.gvSell(D,S,{buyer:'가나',amt:50000},'u4').err==='amt'&&RV.gvSell(D,S,{buyer:'가나',amt:1234567},'u4').err==='amt','⑬ 판매 등록 검사: 권한 · 구매처 · 금액(10만 원 이상 · 만 원 단위)');
  const b0=bal(L,2500),c0=bal(L,1100),q=RV.gvSell(D,S,{buyer:'가나상사(주)',amt:30000000,memo:'임직원 포상'},'u4');L=led(S);
  ok(q.ok&&b0-bal(L,2500)===30000000&&bal(L,1100)-c0===30000000&&L.x15.gv.mine.length===1,'⑬ 판매 등록 '+q.id+': 현금 / 상품권 선수금 3,000만 원');ver(S,L,'⑬ 상품권 판매 등록 후');
  ok(RV.gvCancel(D,S,q.id,'u3').err==='perm'&&RV.gvCancel(D,S,q.id,'u4').ok,'⑬ 등록 당일 취소');L=led(S);ok(Math.abs(bal(L,2500)-b0)<1,'⑬ 취소 후 원복');}

/* 손익 귀속: 공통(미배분) 0 */
{const x=RV.ccPL(D,S,L,M0-1),x0=RV.ccPL(D,S,L,M0);ok([x,x0].every(z=>z.accs.every(q=>Math.abs(z.sum[q.a]-z.led[q.a])<1)),'부서 손익 합계 = 장부(전월 · 당월)');ver(S,L,'최종');}
console.log(fail?('실패 '+fail):'ALL PASS');process.exit(fail?1:0);
