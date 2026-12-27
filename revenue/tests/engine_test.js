// SkyDesk Revenue 엔진 검증(v0.7): 장부 검증 · 심사 결과 = 심어 둔 위반 · 처리 단계별 균형 · 타사 정산 · 판매 보고(DSR) 결재 흐름
require('../src/engine_gen.js');require('../src/engine_calc.js');require('../src/engine_feed.js');require('../src/engine_bsp.js');require('../src/engine_cc.js');require('../src/engine_auth.js');require('../src/engine_master.js');require('../src/engine_mst.js');require('../src/engine_ops.js');require('../src/engine_x15.js');
const RV=globalThis.RV;const STAMP=RV.stamp;RV.stamp=()=>({});        // v0.9.0: 이전 버전 기록을 흉내 내는 시험은 순서 키 없이(이전 버전과 같게) 진행. v0.9.0 블록에서 다시 켬
let fail=0;const ok=(c,m)=>{if(!c){fail++;console.log('FAIL',m);}else if(!process.env.Q)console.log('ok  ',m);};
const asof=process.argv[2]||'2026-12-04';
let t=Date.now();const D=RV.gen(asof);console.log('docs',D.n,'gen ms',Date.now()-t);
const S=RV.newState();t=Date.now();let L=RV.build(D,S);RV.admLedger(D,S,L);console.log('build ms',Date.now()-t);
t=Date.now();L=RV.build(D,S);RV.admLedger(D,S,L);console.log('rebuild(가벼움) ms',Date.now()-t);
const chk=(tag)=>{const v=RV.verify(D,S,L);v.forEach(x=>ok(x.ok,tag+' '+x.nm+' ['+Math.round(x.a)+' / '+Math.round(x.b)+']'));
  for(const [m,r] of L.ma){let s=0;for(const x of r)s+=x;if(Math.abs(s)>1){ok(false,tag+' 월 균형 '+RV.ymStr(m)+' '+s);return;}}ok(true,tag+' 월별 전표 균형');};
chk('초기');
const fs=RV.audit(D),V=RV.VIO,got=new Map();for(const f of fs)got.set(f.i,(got.get(f.i)||0)|V[f.rule]);
let miss=0,extra=0,ex=[];for(let i=0;i<D.n;i++){const a=D.vio[i],b=got.get(i)||0;if(a!==b){if(a&~b)miss++;if(b&~a)extra++;if(ex.length<8)ex.push([i,a,b,RV.AG[D.ag[i]].id,D.au[i],D.ci[i],D.it[i],D.nc[i]]);}}
ok(miss===0&&extra===0,'심사 결과 = 심어 둔 위반 (누락 '+miss+' · 초과 '+extra+') 총 '+fs.length);if(ex.length)console.log(ex);
const cnt={};for(const f of fs)cnt[f.rule]=(cnt[f.rule]||0)+1;console.log('rule counts',JSON.stringify(cnt));
ok(Object.keys(RV.RULES).every(r=>cnt[r]>0),'모든 규칙에 사례 있음');
const ps=new Set(D.pnr);ok(new Set([...ps].map(RV.pnrCode)).size===ps.size,'예약번호 겹침 없음 ('+ps.size+')');
// 유형별 건수 · 좌석 초과 없음
const it=[0,0,0,0],ncs={};for(let i=0;i<D.n;i++){it[D.it[i]]++;ncs[D.nc[i]]=(ncs[D.nc[i]]||0)+1;}console.log('유형(직행·이원·타사 연결·타사 발권)',it.join(' / '),'쿠폰 수',JSON.stringify(ncs));
ok(it[1]>1000&&it[2]>300&&it[3]>300,'이원 · 타사 연결 · 타사 발권 사례 있음');
let over=0;for(let sg=0;sg<RV.ROUTES.length*2;sg++)for(let d=D.G0;d<D.G0+D.NDAY;d++)if(D.load[D.lix(sg,d)]>RV.ROUTES[sg>>1].seats)over++;ok(over===0,'좌석 초과 편 없음');
// 처리 단계
S.lift.L1=1;S.lift.L2=1;L=RV.build(D,S);RV.admLedger(D,S,L);chk('탑승 수신');ok(L.cnt.W===0,'대기 쿠폰 0');
S.rel.H1=1;S.rel.H2=1;L=RV.build(D,S);RV.admLedger(D,S,L);chk('보류 해제');ok(L.heldN===0,'보류 0');
const bad=L.batches.filter(b=>RV.ENT[b.e].id!=='CASH'&&['short','over','late'].includes(b.st));console.log('정산 불일치',bad.map(b=>b.id+' '+b.st+' '+b.diff).join(' | '));ok(bad.length===4&&bad.some(b=>b.vs&&b.st==='over')&&bad.some(b=>b.cbx&&b.st==='short'),'정산 불일치 4건(v0.14.1: BSP 초과 입금 · 지불 거절 포함)');
bad.forEach(b=>S.match[b.id]={why:b.st==='late'?'chase':'pl',day:D.T});L=RV.build(D,S);RV.admLedger(D,S,L);chk('대사 처리');
const nw=fs.filter(f=>f.liable==='ADM'&&RV.admState(D,S,f).st==='new').slice(0,5);nw.forEach((f,k)=>S.adm[f.id]={st:['issued','disputed','upheld','done','withdrawn'][k],day:D.T-3,wday:D.T,cday:D.T});
L=RV.build(D,S);const A=RV.admLedger(D,S,L);chk('ADM 진행');ok(Math.abs(A.ar-L.bal[RV.AI[1230]])<1,'ADM 미수금 잔액 = 발행 − 수금');
// 판매 보고(DSR)
const AGN=k=>k?RV.AG[+k.split('|')[0]].nm+' '+RV.dstr(+k.split('|')[1]):'-';
{const cb=L.batches.filter(b=>RV.ENT[b.e].id==='CASH');let neq=0;for(const b of cb)if(L.dsr(b.ag,b.end).cashK!==b.amt)neq++;ok(neq===0,'부서 · 영업일 현금 회차 금액 = DSR 현금 순수납액 ('+cb.length+'회차)');
  const all=RV.dsrList(D,L,D.T-10,D.T-1),c={};all.forEach(o=>c[o.st]=(c[o.st]||0)+1);console.log('DSR 최근 10일',JSON.stringify(c),'| 가상 상황',Object.keys(L.dsrX).map(k=>k+': '+AGN(L.dsrX[k])).join(' · '),'| 기준 영업일',RV.dstr(L.dsrCal.LB));
  ok(c.rcv>0&&c.ok>0,'DSR 검증 대기 · 승인 사례 있음');
  const X=L.dsrX,g=k=>{const q=X[k].split('|');return L.dsr(+q[0],+q[1]);};
  ok(Object.values(X).every(Boolean)&&new Set(Object.values(X).map(k=>k.split('|')[0])).size===5,'가상 상황 5종이 서로 다른 부서에 배정');
  ok(g('short').st==='rcv'&&RV.dsrHard(g('short')).length===0&&RV.dsrSoft(g('short')).length===1,'현금 부족 건: 승인 가능 · 과부족 1항목');
  ok(RV.dsrHard(g('typo')).some(x=>x.k==='bank')&&RV.dsrHard(g('typo')).some(x=>x.k==='dep'),'입금액 오기 건: 은행 입금 내역 불일치 → 반려 대상');ok(RV.dsrHard(g('noatt')).some(x=>x.k==='att'),'통장 사본 미첨부 건: 반려 대상');
  ok(g('late').st==='none'&&g('late').over>0,'기한 경과 미제출 건');ok(g('ret').st==='ret','반려 건');
  const ar0=L.bal[RV.AI[1200]],okd=RV.dsrOpen(D,L).filter(o=>o.st==='rcv'&&!RV.dsrHard(o).length);
  okd.forEach(o=>RV.dsrAct(D,S,L,o.key,'ok',{u:'u2',hm:'10:00'}));L=RV.build(D,S);RV.admLedger(D,S,L);chk('DSR 승인 '+okd.length+'건');
  const sb=L.batches.find(b=>b.id==='CASH:'+X.short.split('|')[1]+':'+X.short.split('|')[0]);ok(sb&&sb.st==='short'&&sb.diff<0,'현금 부족 승인 → 과부족('+(sb&&sb.diff)+'원) 매출채권 유지');
  ok(L.bal[RV.AI[1200]]<ar0,'DSR 승인 → 매출채권 감소 ('+Math.round((ar0-L.bal[RV.AI[1200]])/1e4)+'만 원)');
  S.match[sb.id]={why:'pl',day:D.T};L=RV.build(D,S);RV.admLedger(D,S,L);chk('과부족 손익 처리');
  // 작성 → 상신 → 결재 → 은행 입금액과 다른 금액은 반려 대상
  const n0=RV.dsrOpen(D,L).find(o=>o.st==='none'&&o.due<=D.T&&o.cashL>0);
  if(n0){const rp={cash:n0.cashL,dep:n0.cashL-100,depDay:n0.due,why:'',memo:''};RV.dsrAct(D,S,L,n0.key,'save',{rep:rp,att:[{k:'bank',nm:'a.jpg'}]});L=RV.build(D,S);ok(L.dsr(n0.ag,n0.day).st==='draft','임시 저장');
    RV.dsrAct(D,S,L,n0.key,'submit',{u:'w'+n0.ag,hm:'09:00'});L=RV.build(D,S);RV.dsrAct(D,S,L,n0.key,'approve',{u:'m'+n0.ag,hm:'09:30'});L=RV.build(D,S);const o=L.dsr(n0.ag,n0.day);
    ok(o.st==='rcv'&&o.steps.length===2&&RV.dsrHard(o).some(x=>x.k==='bank')&&RV.dsrHard(o).some(x=>x.k==='dep'),'상신 · 결재 → 검증 대기, 입금액 불일치는 반려 대상');
    RV.dsrAct(D,S,L,n0.key,'return',{u:'u2',hm:'10:00',m:'입금액 확인'});L=RV.build(D,S);ok(L.dsr(n0.ag,n0.day).st==='ret','반려');}
  const hd=RV.dsrOpen(D,L).filter(o=>o.st==='rcv'&&RV.dsrHard(o).length);hd.forEach(o=>RV.dsrAct(D,S,L,o.key,'return',{u:'u2',hm:'10:30',m:'보완 요청'}));L=RV.build(D,S);ok(hd.length>=2,'자동 대조 불일치 '+hd.length+'건 반려');
  const ns=RV.dsrSim(D,S,L,'11:00');L=RV.build(D,S);RV.admLedger(D,S,L);chk('판매 부서 단계 가상 진행 '+ns+'건');
  const rest=RV.dsrOpen(D,L).filter(o=>o.due<=D.T);ok(rest.length>0&&rest.every(o=>o.st==='rcv'&&!RV.dsrHard(o).length),'가상 진행 후 전부 검증 대기 · 자동 대조 일치 ('+rest.length+'건)');
  rest.forEach(o=>RV.dsrAct(D,S,L,o.key,'ok',{u:'u2',hm:'11:30'}));L=RV.build(D,S);RV.admLedger(D,S,L);chk('DSR 전부 승인');
  ok(RV.dsrOpen(D,L).every(o=>o.due>D.T),'입금 기한 도래분 미승인 0건');
  const cc=RV.closeCheck(D,S,L,D.M0-1).find(x=>x.k==='dsr');console.log('마감 점검 DSR:',cc.txt);
  const lateC=L.batches.filter(b=>RV.ENT[b.e].id==='CASH'&&b.st==='late').length;ok(lateC===0,'현금 회차 미입금 0건');}
// 타사 정산
console.log('타사 정산',L.ich.slice(0,6).map(x=>RV.ymStr(x.m)+' '+RV.PRT[x.p].nm+' 청구 '+Math.round(x.out/1e4)+'만 / 피청구 '+Math.round(x.in/1e4)+'만'+(x.paid?' 정산':' 미정산')).join(' | '));
// 마감 점검
const S0=RV.newState(),L0=RV.build(D,S0);RV.admLedger(D,S0,L0);console.log('초기 마감',RV.closeCheck(D,S0,L0,D.M0-1).map(x=>x.nm+':'+(x.ok?'OK':'NG')+' '+x.txt).join(' | '));
const won=v=>Math.round(v/1e8).toLocaleString()+'억';
console.log('선수금',won(L0.unBal),'| 매출채권',won(L0.bal[RV.AI[1200]]),'| 예수금',won(-L0.bal[RV.AI[2200]]),'| 타사 미수',won(L0.bal[RV.AI[1250]]),'| 타사 미지급',won(-L0.bal[RV.AI[2300]]),'| 쿠폰',JSON.stringify(L0.cnt),'| 보류',L0.heldN);
for(let m=D.M0-3;m<=D.M0;m++){const r=L0.ma.get(m),g=k=>Math.round(-r[RV.AI[k]]/1e8);console.log(RV.ymStr(m),'여객',g(4100),'YQ',g(4110),'수수료',g(4200),'부가',g(4210),'타사수수료',(-r[RV.AI[4220]]/1e8).toFixed(1),'만료',g(4300),'| 대륙',RV.contRep(D,L0,m).map(x=>x.cont+' '+Math.round(x.rev/1e8)+'억 '+(x.pax/x.seats*100).toFixed(0)+'%').join(' '));}
console.log('판매 지역',RV.posRep(D,L0,D.M0-1).map(x=>x.pos+' '+Math.round(x.amt/1e8)+'억').join(' '),'| 유형',RV.smRep(D,L0,D.M0-1).map(x=>x.nm+' '+Math.round(x.amt/1e8)+'억').join(' '));
console.log(RV.routeRep(D,L0,D.M0-1).map(x=>x.r.b+' '+(x.pax/x.seats*100).toFixed(0)+'% 이원'+x.tr+' 타사'+x.op).join(' | '));
for(const k of [1,2,3]){const i=Array.from({length:D.n},(_, j)=>j).find(j=>D.it[j]===k&&D.nc[j]>=2&&D.dd[0][j]<D.T-30);const dv=RV.docView(D,S0,i);console.log('docView it'+k,RV.docNo(D,i),RV.paxName(D,i),dv.cp.map(c=>c.org+'-'+c.dst+':'+c.st+':'+c.f).join(' '),'posts',dv.posts.length,JSON.stringify(dv.m));}
console.log('search',RV.search(D,S0,RV.pnrCode(D.pnr[500])).n,RV.search(D,S0,'가온누리').n,RV.search(D,S0,'KIM').n,RV.search(D,S0,RV.docNo(D,fs[0].i)).n,RV.search(D,S0,'',{sm:2}).n,RV.search(D,S0,'',{cont:'EU'}).n);
/* 자료 업로드(v0.6): 가상 파일 내보내기 → 조각 단위 읽기 → 오류 검사 → 장부 대조 */
{const S1=RV.newState(),L1=RV.build(D,S1),S2=RV.newState();D.liftMiss.forEach(x=>S2.lift[x.id]=1);D.holds.forEach(h=>S2.rel[h.id]=1);const L2=RV.build(D,S2);     // L1 = 초기 상태(탑승 자료 미수신 · 보류 있음), L2 = 수신 · 보류 해제 후
  const run=(from,to,bad,chunk)=>{const ps=RV.feedParser({T:D.T});let carry='';const st=RV.feedExport(D,{from,to,bad},s=>{s=carry+s;let i=0;while(i+chunk<=s.length){ps.push(s.slice(i,i+chunk));i+=chunk;}carry=s.slice(i);});if(carry)ps.push(carry);return {st,F:ps.end()};};
  const pm=D.M0-1,a=run(RV.ymFirst(pm),RV.ymLast(pm),0,4099),ra=RV.feedRecon(D,L2,a.F);
  ok(a.F.n===a.st.rows&&a.F.n===RV.feedCount(D,RV.ymFirst(pm),RV.ymLast(pm))&&!Object.keys(a.F.iss).length&&a.F.meta.virtual,'가상 파일(전월): 내보낸 행 = 읽은 행 ('+a.F.n+'), 오류 없음');
  ok(ra.length===1&&ra[0].ok&&ra[0].fn===ra[0].ln,'가상 파일(전월) 장부 대조 일치 — 구간 '+ra[0].fn+' / 차이 '+Math.round(ra[0].d)+'원(허용 '+ra[0].tol+')');
  ok(['LastName','FirstName','DOB','Gender','Nationality','Seat Number','Pax Title'].every(c=>a.F.meta.pii.includes(c))&&!JSON.stringify(a.F.dict).includes(RV.paxName(D,0).split('/')[0]+'/'),'개인정보 열은 읽지 않음');
  const b=run(RV.ymFirst(D.M0-2),D.T+400,0,65536),rb=RV.feedRecon(D,L2,b.F),stb=RV.feedStats(b.F,D.T),r1=RV.feedRecon(D,L1,b.F),lmM=new Set(D.liftMiss.map(x=>RV.ymOf(x.day)));
  ok(rb.length>=2&&rb.every(x=>x.ok)&&stb.bk.n>0&&stb.fl.n+stb.bk.n===b.F.n,'최근 3개월 + 향후 예약: 수신 · 보류 해제 후 전 월 일치('+rb.length+'개월), 예약분 '+stb.bk.n+'구간 구분');
  ok(r1.filter(x=>lmM.has(x.m)).every(x=>!x.ok&&x.dn>0)&&r1.filter(x=>!lmM.has(x.m)&&x.m<D.M0-1).every(x=>x.ok),'탑승 자료 미수신 편이 있는 달은 불일치로 표시(구간 차이 '+r1.filter(x=>lmM.has(x.m)).map(x=>x.dn).join(' · ')+')');
  const c=run(RV.ymFirst(pm),RV.ymLast(pm),1,7001),fi=k=>(c.F.iss[k]||{n:0}).n,sb=c.st.bad;
  ok(fi('req')===sb.req&&fi('date')===sb.date&&fi('num')===sb.num&&fi('dup')===sb.dup&&fi('neg')===sb.neg&&fi('sci')===sb.sci&&c.F.meta.skip===sb.req+sb.date+sb.num+sb.dup&&c.F.n===c.st.rows-c.F.meta.skip,'오류 포함 견본: 심은 오류 = 찾은 오류 '+JSON.stringify(sb));
  const p2=RV.feedParser({T:D.T});p2.push('출발일,편명,출발지,도착지,운임,통화,환율,성명,생년월일,공항세\r\n2026-11-03,101,ICN,NRT,"150,000",KRW,1,HONG/GILDONG,1980-01-01,"28,000"\r\n2026-11-04,102,NRT,ICN,"12,500.50",JPY,9.2,KIM/A,1990-02-02,3000\r\n"2026-11-05",103,ICN,"KIX",0,KRW,1,"LEE, B",2000-03-03,0');const f2=p2.end();
  ok(f2.n===3&&Math.abs(f2.rev[1]-12500.5*9.2)<1e-6&&f2.meta.pii.join()==='성명,생년월일'&&f2.meta.unused.join()==='공항세'&&f2.dict.rt.join()==='ICN-NRT,NRT-ICN,ICN-KIX','다른 열 이름(한글) 자동 인식 · 따옴표 · 천 단위 쉼표');
  const p3=RV.feedParser({T:D.T,map:{tax:9,orgn:7}});p3.push('출발일,편명,출발지,도착지,운임,통화,환율,성명,생년월일,공항세\n2026-11-03,101,ICN,NRT,150000,KRW,1,HONG/GILDONG,1980-01-01,"28,000"\n');const f3=p3.end();
  ok(f3.tax[0]===28000&&f3.meta.map.orgn==null,'열 매칭 지정 반영, 개인정보 열은 지정해도 읽지 않음');
  let nh=false;try{const p4=RV.feedParser({});p4.push('a,b,c\n1,2,3\n');p4.end();}catch(e){nh=e.message==='NOHEAD';}ok(nh,'열 이름 행이 없으면 오류로 안내');}
/* BSP 대조(v0.7): 가상 보고 파일 내보내기 → 읽기 → 항공권 번호 대조 → 정산 회차 청구액 맞춤 */
{const S1=RV.newState(),L1=RV.build(D,S1);RV.admLedger(D,S1,L1);const S2=RV.newState();D.liftMiss.forEach(x=>S2.lift[x.id]=1);D.holds.forEach(h=>S2.rel[h.id]=1);const L2=RV.build(D,S2);
  for(const ent of ['BSPKR','BSPJP','ARC','BSPDE']){const P=RV.bspPers(D,ent,3)[1],x=RV.bspExport(D,ent,P.key),B=RV.bspParse(x.text),R=RV.bspRecon(D,S1,L1,B),s=R.sum,c=RV.BSP.BCUR[ent],u=RV.MINU(c);
    const tx=RV.bspTx(D,RV.EI[ent],P.from,P.to),lv=v=>c?Math.round(v/RV.fxOf(c,RV.ymOf(P.from))*u)/u:v,nd=tx.filter(t=>R.rows.some(r=>r.k==='amt'&&r.i===t.i&&r.ty===t.ty)).length,amtRows=R.rows.filter(r=>r.k==='amt');
    ok(B.rows.length===x.rows&&!B.meta.skip&&B.meta.virtual&&B.meta.ent===ent&&B.meta.from===P.from&&B.meta.to===P.to,ent+' 가상 BSP 파일: 내보낸 행 = 읽은 행 ('+x.rows+'), 머리말 인식');
    ok(s.bo===x.extra&&s.oo===x.omit&&s.vd===x.vd&&s.vs===x.vs&&s.ok+s.amt+s.bo+s.vd+s.vs===B.rows.length,ent+' 대조: 일치 '+s.ok+' · 금액 차이 '+s.amt+' · 발권 기록 확인 불가 '+s.bo+' · BSP 기록 없음 '+s.oo);
    ok(amtRows.length===nd&&amtRows.every(r=>r.f.length>0&&r.d>0)&&tx.filter(t=>t.f.length&&Math.abs(t.exp-t.rep)>=RV.fxOf(c,RV.ymOf(t.day))/u).every(t=>R.rows.some(r=>r.i===t.i&&r.ty===t.ty&&(r.k==='amt'||r.k==='oo'))),ent+' 금액 차이 건은 모두 심사 적발 내역과 연결 ('+amtRows.length+'건)');
    ok(R.whole&&R.tie&&R.tie.ok,ent+' 장부 대조: 계산한 청구액 = 정산 회차 청구액 (차이 '+(R.tie?Math.round(R.tie.d):'-')+'원 / 허용 '+(R.tie?R.tie.tol:'-')+')');
    const R2=RV.bspRecon(D,S2,L2,B);ok(R2.tie&&R2.tie.ok,ent+' 수신 · 보류 해제 뒤에도 일치');}
  {const h=D.holds.find(x=>RV.AG[x.ag].t==='B');if(h){const ent=RV.ENT[D.ent[h.rows[0]]].id,P=RV.bspPerOf(h.day,ent),x=RV.bspExport(D,ent,P.key),B=RV.bspParse(x.text),R=RV.bspRecon(D,S1,L1,B);ok(R.sum.heldN>0&&R.tie&&R.tie.ok,'보류 중인 판매 자료가 있는 주기: 보류분 '+R.sum.heldN+'건을 빼면 일치');}}
  const P=RV.bspPers(D,'BSPKR',1)[0],x=RV.bspExport(D,'BSPKR',P.key),ls=x.text.split('\r\n'),hi=ls.findIndex(l=>l.startsWith('AgentCode')),B0=RV.bspParse(x.text),R0=RV.bspRecon(D,S1,L1,B0);
  const okRow=R0.rows.find(r=>r.k==='ok'&&r.ty==='SALE'),li=ls.findIndex(l=>l.split(',')[3]===okRow.tk&&l.split(',')[2]==='SALE'),cut=ls.slice();
  cut[li]=cut[li].replace(/,("?)([\d,]+)\1,(CC|CA),$/,(m,q,n,f)=>',"'+(+n.replace(/,/g,'')-10000).toLocaleString('en-US')+'",'+f+',');
  const Rt=RV.bspRecon(D,S1,L1,RV.bspParse(cut.join('\r\n'))),hit=Rt.rows.find(r=>r.tk===okRow.tk&&r.ty==='SALE');
  ok(hit&&hit.k==='amt'&&hit.d===10000&&!hit.f.length&&Rt.sum.amt===R0.sum.amt+1&&!Rt.tie.ok,'보고 금액을 10,000원 낮춘 행을 금액 차이로 찾음(장부 대조도 불일치)');
  const bad=ls.slice(0,hi+4).concat([ls[hi+1],ls[hi+2].replace(/,(\d{13}),/,',9.90E+12,'),ls[hi+3].replace(/,(\d{13}),/,',12345,'),ls[hi+3].replace(/^([^,]*,[^,]*),[^,]*,/,'$1,,')]),Bb=RV.bspParse(bad.join('\r\n')),n=k=>(Bb.iss[k]||{n:0}).n;
  ok(Bb.rows.length===3&&n('dup')===1&&n('sci')===1&&n('tkt')===1&&n('req')===1&&Bb.meta.skip===4,'BSP 파일 오류 행(중복 · 지수 표기 · 번호 형식 · 거래 구분 누락)은 대조에서 제외');
  const kr=RV.bspParse('BSP:,BSPKR\n정산 주기:,'+RV.dstr(P.from)+' ~ '+RV.dstr(P.to)+'\n\n대리점 코드,대리점,거래 구분,항공권 번호,거래일,통화,총액,수수료,순액\n99101001,가온누리투어,발권,'+okRow.tk.slice(0,3)+'-'+okRow.tk.slice(3)+','+RV.dstr(okRow.day)+',KRW,"'+(okRow.b+5000).toLocaleString('en-US')+'","5,000","'+okRow.b.toLocaleString('en-US')+'"\n');
  ok(kr.rows.length===1&&kr.rows[0].tk===okRow.tk&&kr.rows[0].ty==='SALE'&&kr.rows[0].net===okRow.b&&kr.meta.from===P.from,'한글 열 이름 · 줄표가 든 항공권 번호 인식');
  let e1='',e2='';try{RV.bspParse('a,b,c\n1,2,3\n');}catch(e){e1=e.message;}ok(e1==='NOHEAD','BSP 파일에 열 이름 행이 없으면 오류로 안내');}
/* 승인 번호(v0.7): 미등록 번호 → 양식 등록 · 기안 결재 → 항공권 자동 대조 */
{const S9=RV.newState(),V2=RV.VIO;RV.authSync(D,S9);const fs0=RV.audit(D),st0=RV.authStat(D,S9),np=D.AUTH.filter(a=>a&&a.pend).length;
  ok(np===D.AUTH0-D.AUTHB&&np>=6&&st0.tot.pendC===np&&st0.tot.pend>300&&fs0.length===fs.length&&!fs0.some(f=>D.AUTH[D.au[f.i]]&&D.AUTH[D.au[f.i]].pend&&(f.rule==='auth'||f.rule==='fare')),'미등록 승인 번호 '+np+'개 — 항공권 '+st0.tot.pend+'건은 판정 대기(적발 없음)');
  const x=RV.authExport(D),B=RV.authParse(x.text,D,S9);ok(B.rows.length===x.good&&B.meta.skip===2&&B.iss.dup.n===1&&B.iss.date.n===1&&B.meta.virtual&&B.rows.length===np-D.AUTHQ.length,'가상 양식: 등록 가능 '+B.rows.length+'건 · 오류 2건(이미 등록된 번호 · 기간 오류)');
  const n=RV.authRegFile(D,S9,B.rows,'u9');ok(n===B.rows.length&&RV.authSync(D,S9)&&!RV.authSync(D,S9),'양식 등록 '+n+'건 → 심사 다시 계산');
  const fs1=RV.audit(D),got=new Map(),dq=new Set(D.AUTHQ.map(q=>q.k));for(const f of fs1)got.set(f.i,(got.get(f.i)||0)|V2[f.rule]);let miss=0,extra=0,nw=0;
  for(let i=0;i<D.n;i++){let a=D.vio[i];if(!dq.has(D.au[i])){if(D.avio[i]&1){a=(a&~V2.fare)|V2.auth;nw++;}else if(D.avio[i]&2)a|=V2.fare;}const b=got.get(i)||0;if(a!==b){if(a&~b)miss++;if(b&~a)extra++;}}
  const nf=fs1.filter(f=>f.rule==='auth'&&D.au[f.i]>=D.AUTHB),why=k=>nf.filter(f=>f.note.indexOf(k)>=0).length;
  ok(miss===0&&extra===0&&nw>0&&nf.length===nw,'등록 뒤 적발 = 심어 둔 조건 위반 (누락 '+miss+' · 초과 '+extra+') 새 적발 '+nw+'건');
  ok(why('판매처')>0&&why('탑승 기간')>0&&why('발권 한도')===3&&nf.every(f=>f.day===D.T&&f.amt>0),'조건 3종(판매처 '+why('판매처')+' · 탑승 기간 '+why('탑승 기간')+' · 발권 한도 '+why('발권 한도')+') — 적발일은 등록일');
  const st1=RV.authStat(D,S9);ok(st1.tot.pendC===D.AUTHQ.length&&st1.tot.n===st0.tot.n&&st1.tot.ok+st1.tot.vio+st1.tot.low+st1.tot.pend===st1.tot.n&&st1.tot.vio===st0.tot.vio+nw,'번호별 판정 합계 = 사용 항공권 ('+JSON.stringify(st1.tot)+')');
  {const L9=RV.build(D,S9);RV.admLedger(D,S9,L9);ok(RV.verify(D,S9,L9).every(v=>v.ok),'등록 뒤 장부 검증 통과');}
  const rq=RV.authReqs(D,S9),r0=rq[0];ok(rq.length===1&&r0.st==='sub'&&r0.seed&&RV.authDecide(D,S9,r0.rid,r0.by,1).err==='SELF','결재 대기 기안 1건 — 기안자 본인 결재는 차단');
  const dz=RV.authDecide(D,S9,r0.rid,'u10',1),rq2=RV.authReqs(D,S9)[0];RV.authSync(D,S9);RV.audit(D);const st2=RV.authStat(D,S9);
  ok(dz.id===r0.rec.id&&rq2.st==='apv'&&rq2.gw&&/^GW-\d{4}-\d{5}$/.test(rq2.gw.no)&&st2.tot.pend===0&&st2.tot.pendC===0&&S9.auth.rec[dz.id].src==='req'&&RV.authDecide(D,S9,r0.rid,'u10',1).err==='ST','결재 → 번호 등록 · 그룹웨어 전송 기록 · 판정 대기 0건');
  const d1=RV.dstr(D.T+10),d2=RV.dstr(D.T+40),a1=RV.authSubmit(D,S9,{ty:'프로모션',nm:'다낭 특가',cls:'N',rt:'ICN-DAD',agt:'BSP 여행사/제휴 판매사',from:d1,to:d2,fb:'공시',pct:'55',max:'200',emb:'Y'},'u9','시험');
  const r1=a1.rid&&S9.auth.req[a1.rid].rec;ok(a1.rid&&/^PR-\d{4}-\d{3}$/.test(a1.id)&&r1.rt===RV.ROUTES.findIndex(q=>q.b==='DAD')&&r1.agt==='BA'&&r1.max===200&&r1.emb===1&&r1.pct===55,'화면 기안: 번호 자동 부여('+a1.id+') · 같은 틀로 정리');
  /* v0.20.9(R47-04): 자동 부여 표시(aid) · 결재 시점 재검증(이미 등록된 번호의 새 기안은 결재하지 않음 — 등록 조건을 덮지 않음) */
  {const X={id:'PR-TEST8',ty:'프로모션',nm:'시험',cls:'N',rt:'ICN-DAD',agt:'BSP 여행사',from:d1,to:d2,fb:'공시',pct:'55'},S8=JSON.parse(JSON.stringify(S9)),m1=RV.authSubmit(D,S8,X,'u9','수기');
    S8.auth.req['AR-9999-997']=Object.assign(JSON.parse(JSON.stringify(S8.auth.req[m1.rid])),{rec:Object.assign({},S8.auth.req[m1.rid].rec,{pct:70})});
    const z1=RV.authDecide(D,S8,m1.rid,'u10',1,''),z2=RV.authDecide(D,S8,'AR-9999-997','u10',1,''),z3=RV.authDecide(D,S8,'AR-9999-997','u10',0,'번호 중복');
    ok(S9.auth.req[a1.rid].aid===1&&m1.rid&&!S8.auth.req[m1.rid].aid&&z1.id==='PR-TEST8'&&z2.err==='DUP'&&S8.auth.rec['PR-TEST8'].pct===55&&RV.authRegd(D,S8,'PR-TEST8')&&!RV.authRegd(D,S8,'PR-NONE9')&&z3.id==='PR-TEST8'&&S8.auth.req['AR-9999-997'].st==='ret','v0.20.9 자동 부여 표시 · 이미 등록된 번호의 새 기안은 결재 불가(DUP) · 등록 조건 유지 · 반려는 가능');
    /* v0.20.10(R48-04): 2단계 결재선(할인율 50% 이상)도 1단계 결재 기록을 남기기 전에 거절 */
    const S7=JSON.parse(JSON.stringify(S9)),m2=RV.authSubmit(D,S7,Object.assign({},X,{id:'PR-TEST9',pct:'40'}),'u9','2단계');S7.auth.rec['PR-TEST9']=Object.assign({},S7.auth.req[m2.rid].rec,{pct:80,src:'file'});
    const y1=RV.authDecide(D,S7,m2.rid,'u10',1,''),q7=S7.auth.req[m2.rid];
    ok(m2.rid&&m2.line===2&&y1.err==='DUP'&&!q7.a1&&q7.st==='sub'&&S7.auth.rec['PR-TEST9'].pct===80,'v0.20.10 이미 등록된 번호의 2단계 결재선 기안 — 1단계 결재도 거절(DUP) · 결재 기록 없음 · 등록 조건 유지');}
  const e=o=>(RV.authSubmit(D,S9,Object.assign({ty:'GV',cls:'G',from:d1,to:d2,fb:'P',pct:'80'},o),'u9','').err||[]).join();
  ok(e({id:'CP-0412',ty:'CP',cls:'M'})==='dup'&&e({id:a1.id,ty:'PR'})==='dup'&&e({id:'PR-1'})==='fmt'&&e({from:d2,to:d1})==='date'&&e({pct:'0'})==='pct'&&e({cls:'Z'})==='val'&&e({ag:'없는곳'})==='val'&&e({fb:'F'})==='val'&&e({cls:''}).indexOf('req')>=0&&e({ty:'ST',cls:'X',fb:'무상',pct:''})==='','기안 검사: 중복 · 형식 · 기간 · 운임율 · 알 수 없는 값 · 필수 항목');
  RV.authDecide(D,S9,a1.rid,'u10',0,'조건 재검토');ok(RV.authReqs(D,S9).find(q=>q.rid===a1.rid).st==='ret'&&!S9.auth.rec[a1.id]&&!RV.authIds(D,S9).has(a1.id),'반려한 기안은 등록되지 않음');
  const id0=B.rows[0].id,f0=RV.audit(D).find(f=>f.rule==='auth'&&D.AUTH[D.au[f.i]].src==='file'),idB=D.AUTH[D.au[f0.i]].id;S9.adm[f0.id]={st:'issued',day:D.T};
  ok(RV.authBusy(D,S9,idB)&&!RV.authUnreg(D,S9,idB)&&(id0===idB||RV.authUnreg(D,S9,id0)),'ADM을 발행한 번호는 등록 취소 불가');delete S9.adm[f0.id];
  const kr='번호 표,시험\n\n오스코드,구분,제목,등급,대륙,노선,판매유형,대리점코드,시작일,종료일,운임기준,할인율,한도,성수기제외\nGV-T-1,단체,시험 단체,g,아시아 유럽,,여행사/총판,,2027.01.05,2027/3/1,기준 운임,70%,"1,200",Y\nST-T-2,무상,시험 무상,X,,ICN-KIX,직판,CTR,2027-01-01,2027-12-31,무상,,,\n';
  const Bk=RV.authParse(kr,D,S9),k0=Bk.rows[0],k1=Bk.rows[1];ok(Bk.rows.length===2&&k0.conts.join()==='AS,EU'&&k0.agt==='BG'&&k0.fb==='B'&&k0.pct===70&&k0.max===1200&&k0.emb===1&&RV.dstr(k0.to)==='2027-03-01'&&k1.cls==='X'&&k1.fb==='F'&&RV.AG[k1.ag].id==='CTR'&&k1.agt==='D'&&RV.toAuth(k1).k===0&&RV.toAuth(k0).k===.7,'다른 열 이름(오스코드 · 할인율 등) · 날짜 표기 · 천 단위 쉼표 인식');
  let e1='',e2='';try{RV.authParse('a,b\n1,2\n',D,S9);}catch(z){e1=z.message;}try{RV.authParse('승인 번호,종류,명칭,지역,노선,비고\nGV-1,단체,x,,,\n',D,S9);}catch(z){e2=z.message;}ok(e1==='NOHEAD'&&e2==='NOCOL','양식에 열 이름 줄 · 필수 열이 없으면 오류로 안내');
  /* 정정(v0.7.1): 수신 자료는 그대로 두고, 결재를 마친 정정만 판정에 겹쳐 적용 */
  {RV.authSync(D,S9);const A0=RV.audit(D),fv=A0.find(f=>f.rule==='auth'&&f.note.indexOf('판매처')>=0&&D.AUTH[RV.auOf(D,f.i)].src==='file'),i1=fv.i,au0=D.au[i1],n0=A0.length,fa=[{id:'t1',nm:'영업 확인서.jpg',type:'image/jpeg',size:1200}],ee=o=>(RV.fixSubmit(D,S9,Object.assign({i:i1,kind:'ex',why:'사후 승인',att:fa},o),'u2').err||[]).join();
    const okI=(()=>{for(let i=0;i<D.n;i++)if(D._av[i]===1)return i;})();
    ok(ee({att:[]})==='att'&&ee({why:' '})==='why'&&ee({kind:'au',to:D.AUTH[au0].id})==='to'&&ee({kind:'au',to:'GV-NONE-1'})==='to'&&ee({kind:'zz'})==='kind'&&ee({i:okI})==='noex'&&ee({i:-1})==='tk','정정 요청 검사: 증빙 · 사유 · 적용할 번호 · 판정');
    const x1=RV.fixSubmit(D,S9,{i:i1,kind:'ex',why:'영업 사후 승인',att:fa},'u2');
    ok(x1.fid&&/^FX-\d{4}-\d{3}$/.test(x1.fid)&&!RV.authSync(D,S9)&&RV.audit(D).length===n0&&ee({})==='open'&&RV.fixDecide(D,S9,x1.fid,'u2',1).err==='SELF','정정 요청 '+x1.fid+': 결재 전에는 판정 그대로 · 요청자 본인 결재 차단 · 같은 항공권 중복 요청 차단');
    RV.fixDecide(D,S9,x1.fid,'u1',1);const ch=RV.authSync(D,S9),A1=RV.audit(D);
    ok(ch&&D._av[i1]===6&&!A1.some(f=>f.i===i1&&f.rule==='auth')&&A1.length===n0-1&&D.au[i1]===au0&&RV.authStat(D,S9).tot.exc===1,'예외 인정 결재 → 적발에서 제외(판정: 예외 인정), 수신 자료의 번호는 그대로');
    RV.fixRevoke(D,S9,x1.fid,'u1','확인서 무효');RV.authSync(D,S9);ok(RV.audit(D).length===n0&&D._av[i1]===2&&S9.fix.req[x1.fid].st==='can','정정 취소 → 판정이 정정 전으로 돌아가고 기록은 남음');
    const toId=D.AUTH[RV.ROUTES[D.rt[i1]].cont==='AS'?1:2].id,x2=RV.fixSubmit(D,S9,{i:i1,kind:'au',to:toId,why:'판매처 번호 오기',att:fa},'u2');RV.fixDecide(D,S9,x2.fid,'u1',1);RV.authSync(D,S9);RV.audit(D);
    ok(x2.fid&&D.AUTH[RV.auOf(D,i1)].id===toId&&D.au[i1]===au0&&(D._av[i1]===1||D._av[i1]===3)&&S9.fix.req[x2.fid].from===D.AUTH[au0].id&&RV.authBusy(D,S9,toId),'번호 정정 결재 → '+D.AUTH[au0].id+' 대신 '+toId+'로 판정('+RV.AUTHF.AVN[D._av[i1]]+'), 원래 번호 보존');
    const x3=RV.fixSubmit(D,S9,{i:okI,kind:'au',to:toId===D.AUTH[RV.auOf(D,okI)].id?D.AUTH[4].id:toId,why:'시험',att:fa},'u2');RV.fixDecide(D,S9,x3.fid,'u1',0,'근거 부족');ok(S9.fix.req[x3.fid].st==='ret'&&!RV.authSync(D,S9),'반려한 정정은 적용되지 않음');
    /* 같은 예약 일괄 정정: 탑승 기간 밖 단체 1팀 */
    {const fg=RV.audit(D).find(f=>f.rule==='auth'&&f.note.indexOf('탑승 기간')>=0&&D.AUTH[RV.auOf(D,f.i)].src==='file'),ig=fg.i,pe=RV.fixPeers(D,S9,ig),nA=RV.audit(D).length;
      const xg=RV.fixSubmit(D,S9,{i:ig,kind:'ex',why:'단체 일정 변경 — 영업 사후 승인',att:fa,grp:1},'u2');
      ok(pe.length>=5&&pe.every(j=>D.pnr[j]===D.pnr[ig])&&xg.n===pe.length+1&&RV.fixSubmit(D,S9,{i:pe[0],kind:'ex',why:'중복',att:fa},'u2').err.join()==='open'&&!RV.fixPeers(D,S9,pe[1]).length,'같은 예약의 위반 항공권 '+pe.length+'장을 한 건으로 정정 요청 — 포함된 항공권은 다시 요청 불가');
      RV.fixDecide(D,S9,xg.fid,'u1',1);RV.authSync(D,S9);const A3=RV.audit(D);
      ok(A3.length===nA-xg.n&&[ig].concat(pe).every(j=>D._av[j]===6)&&RV.authStat(D,S9).tot.exc===xg.n,'일괄 정정 결재 → '+xg.n+'장 모두 예외 인정');
      RV.fixRevoke(D,S9,xg.fid,'u1','시험 종료');RV.authSync(D,S9);ok(RV.audit(D).length===nA,'일괄 정정 취소 → 모두 정정 전으로');}
    /* 조건 변경: 발권 한도 초과 3장 → 한도 증량 기안(증빙 필수) → 결재 → 위반 해소 */
    const fo=RV.audit(D).filter(f=>f.rule==='auth'&&f.note.indexOf('발권 한도')>=0),idL=D.AUTH[RV.auOf(D,fo[0].i)].id,r0=S9.auth.rec[idL],row=RV.authRowOf(r0),X={};RV.AUTHF.AKEY.forEach((k,j)=>X[k]=String(row[j]));X.max=String(r0.max+10);X.rev=idL;const nB=RV.audit(D).length;
    ok(RV.authSubmit(D,S9,X,'u9','한도 증량').err.join()==='att'&&RV.authSubmit(D,S9,Object.assign({},X,{rev:'GV-AS-26',att:fa}),'u9','x').err.join()==='val','조건 변경: 증빙 필수 · 기존 등록 번호는 변경 불가');
    const c1=RV.authSubmit(D,S9,Object.assign({},X,{att:fa}),'u9','단체 인원 증가로 한도 증량'),cq=RV.authReqs(D,S9).find(q=>q.rid===c1.rid);
    ok(c1.rid&&c1.id===idL&&cq.rev&&cq.old.max===r0.max&&cq.rec.max===r0.max+10&&RV.authSubmit(D,S9,Object.assign({},X,{att:fa}),'u9','중복').err.join()==='dup'&&RV.authBusy(D,S9,idL)&&!RV.authSync(D,S9),'조건 변경 기안 상신: 결재 전에는 조건 그대로 · 같은 번호 중복 기안 차단');
    RV.authDecide(D,S9,c1.rid,'u10',1);RV.authSync(D,S9);const A2=RV.audit(D);
    ok(fo.length===3&&A2.length===nB-3&&!A2.some(f=>f.note.indexOf('발권 한도')>=0)&&S9.auth.rec[idL].ver===2&&S9.auth.rec[idL].max===r0.max+10&&S9.auth.rec[idL].src==='file'&&S9.auth.req[c1.rid].old.max===r0.max&&S9.auth.req[c1.rid].gw,'조건 변경 결재 → 한도 '+r0.max+' → '+(r0.max+10)+'장, 한도 초과 3건 해소 · 이전 조건은 기안에 보존');
    {const L9=RV.build(D,S9);RV.admLedger(D,S9,L9);ok(RV.verify(D,S9,L9).every(v=>v.ok),'정정 · 조건 변경 뒤 장부 검증 통과');}}
  RV.authSync(D,RV.newState());ok(RV.audit(D).length===fs.length&&D.AUTH.length===D.AUTH0,'초기 상태로 되돌리면 심사 결과도 처음과 같음');}
/* 부서 · 코스트센터(v0.8): 부서별 합계 = 장부, 귀속 규칙 */
{const CC=RV.CC,codes=new Set(CC.map(x=>x.c));ok(codes.size===CC.length&&CC.every(x=>x.t==='H'?!x.up:codes.has(x.up)&&CC[RV.CCI[x.up]].t==='H')&&RV.AG.every((a,k)=>{const c=RV.ccOfAg(k);return codes.has(c)&&CC[RV.CCI[c]].t!=='H';})&&RV.AG.every((a,k)=>!a.br||CC[RV.CCI[RV.ccOfAg(k)]].nm===a.nm),'부서 코드표: 코드 겹침 없음 · 모든 판매처에 관리 부서 · 판매 부서는 자기 부서('+CC.length+'개)');
  ok(RV.ccParse('')==='AG'&&RV.ccParse('판매처의 관리 부서')==='AG'&&RV.ccParse('1020')==='1020'&&RV.ccParse('4030 인사팀')==='4030'&&RV.ccParse('한국영업팀')==='1020'&&RV.ccParse('동남아·대양주지역본부')==='2030'&&RV.ccParse('1000')===null&&RV.ccParse('9999')===null&&RV.ccParse('없는부서')===null,'비용 부담 부서 읽기: 코드 · 이름 · 빈칸(판매처 따름), 본부 · 없는 부서는 오류');
  const S0c=RV.newState();RV.authSync(D,S0c);const L0c=RV.build(D,S0c);RV.admLedger(D,S0c,L0c);const R0=RV.ccRep(D,S0c,L0c,D.M0-1),R0b=RV.ccRep(D,S0c,L0c,D.M0);
  ok(R0.tie.every(t=>t.ok)&&R0.tot.sale>0&&R0.tot.comm>0&&R0.tot.disc>0&&R0.tot.wv>0&&R0.rows.filter(r=>CC[RV.CCI[r.c]].t==='H').every(r=>!r.sale&&!r.comm&&!r.disc),'초기 상태 전월: 부서별 합계 = 장부 ('+R0.tie.map(t=>t.nm+' '+Math.round(t.a)).join(' · ')+')');
  const foc=R0.rows.find(r=>r.c==='4030'),pr=RV.ccRep(D,S0c,L0c,D.M0-2).rows.find(r=>r.c==='1010'),agSum=R0.byAg.reduce((a,x)=>a+x.sale,0),auSum=R0.byAu.reduce((a,x)=>a+x.d,0);
  ok(foc.disc>0&&foc.dn>0&&!foc.sale&&Math.abs(agSum-R0.tot.sale)<1&&Math.abs(auSum-R0.tot.disc)<1&&R0.byAu.filter(x=>CC[x.c].c==='4030').every(x=>D.AUTH[x.au].id==='ST-FOC'),'임직원 우대 항공권의 무상 금액은 인사팀('+foc.dn+'장 · '+Math.round(foc.disc/1e4)+'만 원), 판매처별 · 번호별 내역 합 = 부서 합');
  /* 처리 뒤: 정산 차액 · 현금 과부족 · ADM 발행/철회 */
  const S8=JSON.parse(JSON.stringify(S));RV.authSync(D,S8);let L8=RV.build(D,S8);RV.admLedger(D,S8,L8);
  L8.batches.filter(b=>b.e===RV.EI.CASH&&(b.st==='short'||b.st==='over')&&!b.res).forEach(b=>S8.match[b.id]={why:'pl',day:D.T});L8=RV.build(D,S8);RV.admLedger(D,S8,L8);
  const cq=L8.batches.filter(b=>b.e===RV.EI.CASH&&(b.st==='short'||b.st==='over')&&b.diff&&b.res&&b.res.why==='pl');
  let all=true;for(let m=D.M0-3;m<=D.M0;m++)if(!RV.ccRep(D,S8,L8,m).tie.every(t=>t.ok))all=false;const R8=RV.ccRep(D,S8,L8,D.M0),cashD=cq.reduce((a,b)=>a-b.diff,0),unitD=R8.rows.filter(r=>r.c!=='4010').reduce((a,r)=>a+r.diff,0),hq=R8.rows.find(r=>r.c==='4010');
  ok(all&&cq.length>0&&Math.abs(unitD-cashD)<1&&cq.every(b=>R8.rows.find(r=>r.c===RV.ccOfAg(b.ag)).diff!==0)&&R8.tie.find(t=>t.k==='diff').a!==0&&R8.tot.adm>0,'처리 뒤 4개월 모두 일치 — 현금 과부족 '+cashD+'원은 그 판매 부서, 정산처 차액 '+hq.diff+'원은 수입관리팀');
  /* 승인 번호 등록 뒤: 번호에 적은 비용 부담 부서로 */
  const x=RV.authExport(D),B=RV.authParse(x.text,D,S0c);RV.authRegFile(D,S0c,B.rows,'u9');RV.authSync(D,S0c);const L1c=RV.build(D,S0c);RV.admLedger(D,S0c,L1c);const R1=RV.ccRep(D,S0c,L1c,D.M0-1),R1b=RV.ccRep(D,S0c,L1c,D.M0);
  ok(B.rows.every(r=>r.cc&&r.cc!=='AG'&&codes.has(r.cc))&&R1.tie.every(t=>t.ok)&&R1.tot.disc+R1b.tot.disc>R0.tot.disc+R0b.tot.disc&&R1.byAu.concat(R1b.byAu).some(q=>D.AUTH[q.au].src==='file'&&CC[q.c].c===D.AUTH[q.au].cc),'양식의 비용 부담 부서('+[...new Set(B.rows.map(r=>r.cc))].join(' · ')+')로 할인 금액 귀속');
  RV.authSync(D,RV.newState());
  /* v0.8.1 ~ v0.8.2: 손익 전표에 부서 코드 — 계정마다 부서 합 + 공통 = 장부, 카드 · 결제 수수료와 외환 차손익도 판매처(부서)에 붙는다 */
  let plOk=true,comOk=true,some=0,cardDept=new Set(),cardSum=0,cardLed=0;const aCard=RV.AI[5110],aFx=RV.AI[5900];
  for(const [SS,LL] of [[RV.newState(),null],[S8,L8]]){const Lx=LL||(()=>{RV.authSync(D,SS);const l=RV.build(D,SS);RV.admLedger(D,SS,l);return l;})();
    for(let m=D.M0-3;m<=D.M0;m++){const X=RV.ccPL(D,SS,Lx,m);for(const q of X.accs){if(Math.abs(X.sum[q.a]+X.com[q.a]-X.led[q.a])>=1)plOk=false;if(Math.abs(X.com[q.a])>=1)comOk=false;}
      X.rows.forEach((r,k)=>{if(Math.abs(r[aCard])>=1){cardDept.add(CC[k].c);cardSum+=r[aCard];}});cardLed+=X.led[aCard];
      if(X.rows.some((r,k)=>CC[k].t==='H'&&r.some(v=>Math.abs(v)>=.5)))plOk=false;some+=X.rows.filter(r=>r.some(v=>Math.abs(v)>=.5)).length;}}
  RV.authSync(D,S8);
  ok(plOk&&comOk&&some>40&&cardDept.size>=5&&Math.abs(cardSum-cardLed)<1&&cardLed>0&&![...cardDept].some(c=>CC[RV.CCI[c]].t==='C'),'부서 손익: 4개월 × 처리 전후 모두 계정마다 부서 합 = 장부(공통 0), 카드 · 결제 수수료는 판매 부서 '+cardDept.size+'곳에 귀속');
  const Sc=JSON.parse(JSON.stringify(S8)),g=Sc.cfg.cc,tv=RV.AG.find(a=>a.t!=='D'&&a.t!=='O'&&a.t!=='A'&&a.pos==='KR'),tvk=RV.AG.indexOf(tv),ck=(op,x)=>RV.ccCheck(D,Sc,op,x),M0=D.M0;RV.ccSync(Sc,M0);
  ok(ck('add',{c:'109',nm:'가',t:'P',up:'1000'})&&ck('add',{c:'1020',nm:'가',t:'P',up:'1000'})&&ck('add',{c:'1090',nm:'한국영업팀',t:'P',up:'1000'})&&ck('add',{c:'1090',nm:'가',t:'P',up:'1020'})&&ck('add',{c:'1090',nm:'가',t:'X',up:'1000'})&&!ck('add',{c:'1090',nm:'동남아영업팀',t:'P',up:'1000'})&&!ck('add',{c:'5000',nm:'신사업본부',t:'H',up:''})
    &&ck('nm',{c:'2011',nm:'가'})&&!ck('nm',{c:'2011',nm:'도쿄지점'})&&!ck('nm',{c:'1000',nm:'영업총괄본부'})&&ck('nm',{c:'1020',nm:'인사팀'})&&!ck('nm',{c:'1020',nm:'국내영업팀'})&&ck('off',{c:'1020'})&&ck('off',{c:'3010'})&&ck('off',{c:'4030'})&&!ck('off',{c:'4020'})&&ck('off',{c:'1000'})
    &&ck('up',{c:'1000',up:'2000'})&&ck('up',{c:'1020',up:'1010'})&&!ck('up',{c:'1020',up:'2000'})
    &&ck('ag',{ag:RV.AG.find(a=>a.t==='D').id,c:'1020',m:M0})&&ck('ag',{ag:tv.id,c:'4020',m:M0})&&ck('ag',{ag:tv.id,c:'1000',m:M0})&&ck('ag',{ag:tv.id,c:'2010'})&&ck('ag',{ag:tv.id,c:'2010',m:M0-2})&&ck('ag',{ag:tv.id,c:'2010',m:M0+2})&&!ck('ag',{ag:tv.id,c:'2010',m:M0})&&!ck('ag',{ag:tv.id,c:'2010',m:M0+1}),'코드표 편집 검사: 코드 형식 · 겹침 · 본부 · 판매 부서 고정 · 사용 중인 부서 중지 불가 · 관리 부서는 수익 부서만 · 마감한 달부터는 변경 불가');
  /* 관리 부서 변경은 적용 시작 월부터 — 앞 달은 그대로 */
  const bP=RV.ccRep(D,S8,L8,M0-1),bC=RV.ccRep(D,S8,L8,M0),s20P=bP.rows.find(r=>r.c==='1020').sale,s20C=bC.rows.find(r=>r.c==='1020').sale,agC=bC.byAg.find(x=>x.ag===tvk);
  g.add.push({c:'1090',nm:'동남아영업팀',t:'P',up:'1000',d:''});g.nm['1010']='운임기획팀';g.off['4020']=1;RV.ccSync(Sc,M0);RV.ccAgSet(Sc,tv.id,RV.ymFirst(M0),'1090');RV.ccSync(Sc,M0);
  const aP=RV.ccRep(D,Sc,L8,M0-1),aC=RV.ccRep(D,Sc,L8,M0),n90=aC.rows.find(r=>r.c==='1090'),X1=RV.ccPL(D,Sc,L8,M0),X0=RV.ccPL(D,Sc,L8,M0-1),hist=RV.ccAgHist();
  ok(RV.CC.length===34&&RV.ccOfAg(tvk)==='1090'&&RV.ccOfAgM(tvk,M0-1)==='1020'&&RV.ccNm('1010')==='운임기획팀'&&RV.CC[RV.CCI['4020']].off===1&&RV.ccParse('4020')===null&&RV.ccParse('동남아영업팀')==='1090'&&aP.tie.every(t=>t.ok)&&aC.tie.every(t=>t.ok)
    &&Math.abs(aP.rows.find(r=>r.c==='1020').sale-s20P)<1&&!aP.rows.find(r=>r.c==='1090').sale&&agC&&Math.abs(n90.sale-agC.sale)<1&&Math.abs(s20C-aC.rows.find(r=>r.c==='1020').sale-agC.sale)<1
    &&X1.accs.every(q=>Math.abs(X1.sum[q.a]-X1.led[q.a])<1)&&X0.rows[RV.CCI['1090']].every(v=>Math.abs(v)<.5)&&ck('off',{c:'1090'})!==''&&hist.length===1&&hist[0].m===M0&&hist[0].d===RV.ymFirst(M0)&&hist[0].from==='1020'&&hist[0].to==='1090','관리 부서 변경은 적용 시작 월부터: '+tv.nm+' → 1090, 전월은 한국영업팀 그대로 · 당월 판매액 '+Math.round(n90.sale/1e4)+'만 원 이동, 부서별 합계 = 장부');
  RV.ccAgSet(Sc,tv.id,RV.ymFirst(M0+1),'2010');RV.ccSync(Sc,M0);const fut=RV.ccOfAg(tvk)==='1090'&&RV.ccOfAgM(tvk,M0+1)==='2010'&&RV.ccUsed(D,Sc,'2010')&&RV.ccAgHist().length===2;
  RV.ccAgSet(Sc,tv.id,RV.ymFirst(M0),'1020');RV.ccSync(Sc,M0);const back=RV.ccOfAg(tvk)==='1020'&&RV.ccOfAgM(tvk,M0+1)==='2010'&&g.ag[tv.id].length===1&&g.ag[tv.id][0].d===RV.ymFirst(M0+1);RV.ccAgSet(Sc,tv.id,RV.ymFirst(M0+1),'2010');const same=g.ag[tv.id].length===1;
  RV.ccAgSet(Sc,tv.id,RV.ymFirst(M0+1),'1020');const gone=!g.ag[tv.id];g.ag[tv.id]='1090';RV.ccSync(Sc,M0);const old=RV.ccOfAgM(tvk,M0-3)==='1090';
  ok(fut&&back&&same&&gone&&old,'변경 내역: 예정된 변경은 그 달부터, 같은 달은 덮어쓰기, 앞과 같아지는 줄은 삭제, 예전 저장 형식(전체 기간)도 읽음');
  /* 본부 추가 · 소속 변경 · 사용 중지 */
  g.add.push({c:'5000',nm:'신사업본부',t:'H',up:''});g.up['1090']='5000';RV.ccSync(Sc,M0);
  const hOk=RV.CC[RV.CCI['5000']].t==='H'&&RV.CC[RV.CCI['1090']].up==='5000'&&ck('off',{c:'5000'})!==''&&RV.ccRep(D,Sc,L8,M0).tie.every(t=>t.ok);
  g.off['5000']=1;RV.ccSync(Sc,M0);const hOff=ck('up',{c:'1040',up:'5000'})!==''&&ck('add',{c:'5010',nm:'가나',t:'P',up:'5000'})!=='';g.ag={};g.off['1090']=1;RV.ccSync(Sc,M0);
  ok(hOk&&hOff&&ck('on',{c:'1090'})!==''&&!ck('off',{c:'5000'})&&!ck('on',{c:'5000'}),'본부: 추가 · 소속 변경, 사용 중인 소속 부서가 있으면 중지 불가, 중지한 본부에는 부서를 두거나 재개할 수 없음');
  /* 부서별 전표 줄 · 회계 시스템 전송 상태 */
  RV.ccSync(S8,M0);const G2=RV.ccGl(D,S8,L8,M0-2),G0=RV.ccGl(D,S8,L8,M0),netLed=G2.X.accs.reduce((a,q)=>a+G2.X.led[q.a],0);
  const Sg=JSON.parse(JSON.stringify(S8));Sg.glx={};Sg.glx[M0-2]={day:D.T,u:'u4',n:G2.n,sig:G2.sig};const G2s=RV.ccGl(D,Sg,L8,M0-2);Sg.reopen[M0-2]=1;const G2r=RV.ccGl(D,Sg,L8,M0-2);delete Sg.reopen[M0-2];
  Sg.cfg.cc.add.push({c:'1090',nm:'동남아영업팀',t:'P',up:'1000',d:''});Sg.cfg.cc.ag[tv.id]='1090';RV.ccSync(Sg,M0);const G2x=RV.ccGl(D,Sg,L8,M0-2);RV.ccSync(S8,M0);
  ok(G2.tie&&G2.n>30&&Math.abs(G2.dr-G2.cr-netLed)<1&&G2.lines.every(l=>(l.dr>0)!==(l.cr>0)&&l.cc)&&G2.st==='ready'&&G0.st==='open'&&RV.ccGl(D,S8,L8,M0-2).sig===G2.sig&&G2s.st==='sent'&&G2r.st==='reopened'&&G2x.st==='stale'&&G2x.sig!==G2.sig,'부서별 전표 '+G2.n+'줄: 차변 − 대변 = 장부 손익 계정 합, 전송 상태(마감 전 · 전송 가능 · 전송 완료 · 마감 취소 · 전송 뒤 변경)');
  /* 부서 예산(가상) */
  const Sb=JSON.parse(JSON.stringify(S8));Sb.cfg.cc.bud0=null;Sb.cfg.cc.bud={};const seeded=RV.ccBudSeed(D,Sb,L8),again=RV.ccBudSeed(D,Sb,L8),b0=Sb.cfg.cc.bud0,BR=RV.ccBudRep(D,Sb,L8,M0-1),BC=RV.ccBudRep(D,Sb,L8,M0),r20=BR.rows.find(r=>r.c==='1020');
  Sb.cfg.cc.bud['1020']={s:1e9};const o20=RV.ccBudOf(Sb,'1020'),BR2=RV.ccBudRep(D,Sb,L8,M0-1),dd=Object.keys(b0).filter(c=>b0[c].d>0),dx=(BR.rows.find(r=>r.disc>1e6)||{}).c;Sb.cfg.cc.bud[dx]={d:1e6};const BR3=RV.ccBudRep(D,Sb,L8,M0-1),rd=BR3.rows.find(r=>r.c===dx);
  ok(seeded&&!again&&Object.keys(b0).length>=15&&Object.values(b0).every(x=>x.s%1e7===0&&x.d%1e6===0)&&dd.length>=3&&BR.prog===1&&BC.prog>0&&BC.prog<=1&&r20&&r20.s===b0['1020'].s&&Math.abs(r20.sr-r20.sale/r20.s)<1e-9&&Math.abs(BR.tot.s-BR.rows.reduce((a,r)=>a+r.s,0))<1
    &&o20.s===1e9&&o20.d===b0['1020'].d&&o20.own&&BR2.rows.find(r=>r.c==='1020').s===1e9&&rd.disc>0&&rd.st===2&&BR3.over>=1&&BR.rows.every(r=>CC[RV.CCI[r.c]].t!=='H'),'부서 예산: 기본값은 한 번만 만들어 저장('+Object.keys(b0).length+'개 부서, 할인 한도 '+dd.length+'곳), 고친 값 우선, 한도 초과 판정');
  RV.ccSync(null);
  ok(RV.CC.length===33&&RV.ccOfAg(tvk)==='1020'&&RV.ccNm('1010')==='영업기획팀'&&!RV.CC[RV.CCI['4020']].off&&JSON.stringify(RV.newCfg().cc)==='{"add":[],"nm":{},"off":{},"ag":{},"up":{},"bud":{},"bud0":null}','초기화하면 기본 코드표 33개');}
/* v0.8.3 — GPT 1차 검수 반영: 발행한 ADM의 보존(재판정과 분리) · BSP 통화 검증 · 결재 대기 기안의 비용 부담 부서 · 전송 서명 범위 */
{const AI=RV.AI,fa=[{id:'t1',nm:'영업 확인서.jpg',type:'image/jpeg',size:1200}],W=v=>Math.round(v).toLocaleString();
  const led=S=>{RV.ccSync(S,D.M0);RV.authSync(D,S);const L=RV.build(D,S);RV.admLedger(D,S,L);return L;},bal=(S,L,tag)=>{const v=RV.verify(D,S,L);v.forEach(x=>ok(x.ok,tag+' '+x.nm));for(const [m,r] of L.ma){let t=0;for(const x of r)t+=x;if(Math.abs(t)>1){ok(false,tag+' 월 균형 '+RV.ymStr(m));return;}}};
  const row=(L,m,a)=>{const r=L.ma.get(m);return r?r[AI[a]]:0;},tie=(S,L)=>{for(let m=D.M0-4;m<=D.M0;m++)if(!RV.ccRep(D,S,L,m).tie.every(t=>t.ok))return false;return true;};
  /* R1-01 가: 이번 달에 발행한 ADM → 예외 인정 결재 → 장부 유지 → 철회일에 환입 */
  {const S=RV.newState();let L=led(S);const f=RV.admAll(D,S).find(f=>f.liable==='ADM'&&(f.rule==='auth'||f.rule==='fare')&&RV.admState(D,S,f).st==='new'&&D._av[f.i]>=2&&D._av[f.i]<=3&&!RV.held(D,S,f.i)),v=f.amt+f.fee,m=D.M0;
    RV.admSet(D,S,f,'issued');L=led(S);const a0=L.bal[AI[1230]],r0=L.bal[AI[4400]],mr0=row(L,m,4400),n0=RV.audit(D).length;
    ok(S.adm[f.id].f&&S.adm[f.id].f.amt===f.amt&&S.adm[f.id].f.fee===f.fee,'ADM 발행 시 금액을 기록에 고정 ('+f.id+' '+W(v)+'원)');
    const x=RV.fixSubmit(D,S,{i:f.i,kind:'ex',why:'영업 사후 승인',att:fa},'u2');RV.fixDecide(D,S,x.fid,'u1',1);L=led(S);const all=RV.admAll(D,S),g=all.find(q=>q.id===f.id),rj=RV.admRj(D,S);
    ok(RV.audit(D).length===n0-1&&!RV.audit(D).some(q=>q.id===f.id)&&D._av[f.i]===6,'예외 인정 결재 → 현재 판정에서는 적발 해소');
    ok(g&&g.rj&&g.rj.gone&&g.amt===f.amt&&L.bal[AI[1230]]===a0&&L.bal[AI[4400]]===r0&&row(L,m,4400)===mr0&&S.adm[f.id].st==='issued','발행한 ADM은 재판정 후에도 장부 유지 (1230 '+W(a0)+' · 4400 '+W(-r0)+')');
    ok(rj.length===1&&rj[0].id===f.id&&L.adm.rjN===1&&L.adm.rjA===v&&RV.closeCheck(D,S,L,m).find(c=>c.k==='aud').warn&&tie(S,L),'재판정 후속 조치 대상 1건으로 표시 · 부서별 ADM 합계 = 장부 4400');bal(S,L,'재판정 후');
    RV.admSet(D,S,g,'withdrawn');L=led(S);
    ok(S.adm[f.id].st==='withdrawn'&&!S.adm[f.id].rfd&&S.adm[f.id].wday===D.T&&L.bal[AI[1230]]===a0-v&&L.bal[AI[4400]]===r0+v&&RV.admRj(D,S).length===0&&RV.admAll(D,S).some(q=>q.id===f.id)&&tie(S,L),'ADM 철회 → 철회일에 환입 (1230 −'+W(v)+' · 4400 −'+W(v)+'), 이력은 유지');bal(S,L,'철회 후');}
  /* R1-01 나: 마감한 월에 수금까지 마친 건(가상 과거분) → 예외 인정 → 마감 월 불변 → 환급일에 환입 */
  {const S=RV.newState();let L=led(S);const f=RV.admAll(D,S).find(f=>f.liable==='ADM'&&(f.rule==='auth'||f.rule==='fare')&&RV.admState(D,S,f).st==='done'&&RV.ymOf(f.day)<=D.M0-3&&D._av[f.i]>=2&&D._av[f.i]<=3&&!RV.held(D,S,f.i)),st=RV.admState(D,S,f),v=f.amt+f.fee,m=RV.ymOf(st.day),mc=RV.ymOf(Math.min(D.T,st.day+18));
    const snap=L=>[m,mc].map(q=>[row(L,q,4400),row(L,q,1230),row(L,q,1100)].join()).join('|'),s0=snap(L),c0=row(L,D.M0,4400),k0=row(L,D.M0,1100),b0=L.bal.slice();
    const x=RV.fixSubmit(D,S,{i:f.i,kind:'ex',why:'영업 사후 승인',att:fa},'u2');RV.fixDecide(D,S,x.fid,'u1',1);L=led(S);const g=RV.admAll(D,S).find(q=>q.id===f.id);
    ok(RV.isClosed(D,S,m)&&g&&g.rj&&g.rj.gone&&snap(L)===s0&&L.bal.every((q,k)=>Math.abs(q-b0[k])<1)&&RV.admState(D,S,g).st==='done','마감 월('+RV.ymStr(m)+')에 수금한 ADM '+W(v)+'원: 재판정 후에도 마감 월 금액 불변');
    RV.admSet(D,S,g,'withdrawn');L=led(S);const u=S.adm[f.id];
    ok(u.rfd===1&&u.wday===D.T&&u.f.amt===f.amt&&snap(L)===s0&&row(L,D.M0,4400)===c0+v&&row(L,D.M0,1100)===k0-v&&Math.abs(L.bal[AI[4400]]-(b0[AI[4400]]+v))<1&&Math.abs(L.bal[AI[1230]]-b0[AI[1230]])<1&&RV.admRj(D,S).length===0&&tie(S,L),'환급 처리 → 환급일(이번 달)에 ADM 수입 −'+W(v)+' · 현금 −'+W(v)+', 마감 월 불변');bal(S,L,'환급 후');}
  /* R1-01 다: 정정으로 새로 생긴 적발은 과거 월 건이어도 「대기」에서 시작(마감 월에 자동 계상하지 않음) */
  {const S=RV.newState();let L=led(S);const av=D._av;let pick=null;
    for(let i=0;i<D.n&&!pick;i++){if(av[i]!==1||!D.au[i]||RV.AG[D.ag[i]].t==='D'||RV.ymOf(D.iss[i])>D.M0-3||RV.held(D,S,i)||D._fb.has(i+'-auth')||D._fb.has(i+'-fare'))continue;
      for(let k=1;k<D.AUTH0;k++){const A=D.AUTH[k];if(k===D.au[i]||A.pend||A.seed||A.max||(A.reg||0)>D.iss[i])continue;if(RV.authOk(A,D.rt[i],D.ci[i],D.ag[i],D.od[0][i]||D.dd[0][i])){pick=[i,A.id];break;}}}
    if(pick){const [i,to]=pick,m=RV.ymOf(D.iss[i]),s0=[row(L,m,4400),row(L,m,1230)].join(),x=RV.fixSubmit(D,S,{i,kind:'au',to,why:'번호 오기 정정',att:fa},'u2');RV.fixDecide(D,S,x.fid,'u1',1);L=led(S);
      const nf=RV.admAll(D,S).filter(f=>f.i===i&&(f.rule==='auth'||f.rule==='fare')&&!D._fb.has(f.id));
      ok(nf.length===1&&RV.ymOf(nf[0].day)===m&&RV.admState(D,S,nf[0]).st==='new'&&[row(L,m,4400),row(L,m,1230)].join()===s0,'번호 정정으로 새로 생긴 과거 월('+RV.ymStr(m)+') 적발은 「대기」에서 시작 — 마감 월 불변');}
    else ok(false,'번호 정정 시험 대상 없음');}
  /* R1-01 라: 발행 금액과 현재 재계산 금액이 다른 경우(조건 변경으로 금액 변동) — 장부는 발행 금액 기준. 가상 자료에는 이 경로의 사례가 없어 처리 기록의 고정 금액을 직접 바꿔 확인 */
  {const S=RV.newState();let L=led(S);const f=RV.admAll(D,S).find(f=>f.liable==='ADM'&&f.rule==='fare'&&RV.admState(D,S,f).st==='new'&&!RV.held(D,S,f.i)),a0=L.bal[AI[1230]];
    RV.admSet(D,S,f,'issued');S.adm[f.id].f.amt=f.amt+1000;L=led(S);const g=RV.admAll(D,S).find(q=>q.id===f.id),v=f.amt+1000+f.fee;
    ok(g.amt===f.amt+1000&&g.rj&&g.rj.amt===f.amt&&!g.rj.gone&&L.bal[AI[1230]]===a0+v&&RV.admRj(D,S).length===1&&tie(S,L),'발행 금액 ≠ 재판정 금액: 장부는 발행 금액('+W(v)+'원) 기준, 재판정 금액은 표시만');
    RV.admSet(D,S,g,'withdrawn');L=led(S);ok(L.bal[AI[1230]]===a0&&S.adm[f.id].f.amt===f.amt+1000&&RV.admRj(D,S).length===0&&tie(S,L),'금액 변동 건 철회 → 발행 금액 전액 환입');bal(S,L,'금액 변동 철회 후');}
  /* R1-02: BSP 파일의 통화가 정산 통화와 다르면 오류 행으로 제외 */
  {const S=RV.newState(),L=led(S),P=RV.bspPers(D,'BSPKR',1)[0],x=RV.bspExport(D,'BSPKR',P.key),ls=x.text.split('\r\n'),hi=ls.findIndex(l=>l.startsWith('AgentCode')),k=ls.findIndex((l,j)=>j>hi&&/,FEE,/.test(l)&&/,KRW,/.test(l)),kk=k>0?k:hi+1,tk=ls[kk].split(',')[3];
    const B0=RV.bspParse(ls.join('\r\n')),a=ls.slice();a[kk]=a[kk].replace(',KRW,',',USD,');const B1=RV.bspParse(a.join('\r\n')),R1=RV.bspRecon(D,S,L,B1),h1=R1.rows.find(r=>r.tk===tk&&r.ty===ls[kk].split(',')[2]);
    const b=ls.slice();b[kk]=b[kk].replace(',KRW,',',,');const B2=RV.bspParse(b.join('\r\n'));
    ok(!B0.iss.cur&&B1.iss.cur&&B1.iss.cur.n===1&&B1.iss.cur.rows[0]===kk+1&&B1.rows.length===B0.rows.length-1&&R1.skip===1&&h1&&h1.k==='oo'&&B2.iss.cur&&B2.iss.cur.n===1&&RV.BSP.BISS.cur,'BSPKR 파일의 USD 행(행 '+(kk+1)+')과 통화 누락 행은 오류 행으로 제외 — 일치로 판정하지 않음');
    const jp=RV.bspExport(D,'BSPJP',RV.bspPers(D,'BSPJP',1)[0].key),Bj=RV.bspParse(jp.text);ok(!Bj.iss.cur&&Bj.rows.length===jp.rows,'외화 BSP(BSPJP)의 정상 파일은 통화 오류 없음');}
  /* R1-03: 결재 대기 기안이 지정한 비용 부담 부서 — 사용 중지 차단 · 결재 시점 재검증 */
  {const S=RV.newState();led(S);const up=RV.CC.find(x=>x.t==='H').c;S.cfg.cc.add.push({c:'9901',nm:'시험 부서',t:'C',up});RV.ccSync(S,D.M0);
    const d1=RV.dstr(D.T+10),d2=RV.dstr(D.T+40),a=RV.authSubmit(D,S,{id:'PR-TEST1',ty:'프로모션',nm:'시험',cls:'N',rt:'ICN-DAD',agt:'BSP 여행사',from:d1,to:d2,fb:'공시',pct:'55',cc:'9901'},'u9','시험'),e1=RV.ccCheck(D,S,'off',{c:'9901'});
    S.cfg.cc.off['9901']=1;RV.ccSync(S,D.M0);const z=RV.authDecide(D,S,a.rid,'u10',1),st1=RV.authReqs(D,S).find(q=>q.rid===a.rid).st;
    delete S.cfg.cc.off['9901'];RV.ccSync(S,D.M0);RV.authDecide(D,S,a.rid,'u10',0,'부서 변경 후 재상신');const e2=RV.ccCheck(D,S,'off',{c:'9901'});
    ok(a.rid&&/결재 대기/.test(e1)&&z.err==='CC'&&st1==='sub'&&!S.auth.rec['PR-TEST1']&&e2==='','결재 대기 기안의 비용 부담 부서: 사용 중지 차단 · 중지된 부서는 결재 시점에 거부 · 반려 후에는 중지 가능');
    const S2=RV.newState();led(S2);S2.cfg.cc.add.push({c:'9901',nm:'시험 부서',t:'C',up});RV.ccSync(S2,D.M0);const a2=RV.authSubmit(D,S2,{id:'PR-TEST2',ty:'프로모션',nm:'시험',cls:'N',rt:'ICN-DAD',agt:'BSP 여행사',from:d1,to:d2,fb:'공시',pct:'55',cc:'9901'},'u9','시험'),z2=RV.authDecide(D,S2,a2.rid,'u10',1);RV.authSync(D,S2);
    ok(z2.id==='PR-TEST2'&&S2.auth.rec['PR-TEST2'].cc==='9901'&&/승인 번호/.test(RV.ccCheck(D,S2,'off',{c:'9901'})),'사용 중인 부서의 기안은 정상 결재 · 등록 후에도 사용 중지 차단');RV.ccSync(null);}
  /* R1-04: 전송 서명은 전송 항목(계정 코드 · 부서 코드 · 금액) 기준 — 이름 변경은 재전송 대상 아님 */
  {const S=RV.newState(),L=led(S),m=D.M0-2,g=RV.ccGl(D,S,L,m);S.glx[m]={day:D.T,sig:g.sig,n:g.n,dr:g.dr,cr:g.cr,u:'u1'};const c=g.lines.find(l=>l.cc&&RV.CC[RV.CCI[l.cc]].t==='P'&&!RV.ccUnit(l.cc)).cc,n0=RV.ccNm(c);
    S.cfg.cc.nm[c]=n0+' 변경';RV.ccSync(S,D.M0);const g2=RV.ccGl(D,S,L,m);
    ok(g.st==='ready'&&g2.st==='sent'&&g2.sig===g.sig&&g2.lines.find(l=>l.cc===c).ccn===n0+' 변경','부서 이름만 변경하면 전송 서명 불변(전송 완료 유지) — 전송 항목은 코드 · 금액');RV.ccSync(null);}
  /* 이전 버전(v0.8.2)에서 저장한 처리 기록(고정 금액 없음)도 보충 후에는 재판정과 무관하게 유지 */
  {const S=RV.newState();let L=led(S);const f=RV.admAll(D,S).find(f=>f.liable==='ADM'&&(f.rule==='auth'||f.rule==='fare')&&RV.admState(D,S,f).st==='new'&&D._av[f.i]>=2&&D._av[f.i]<=3&&!RV.held(D,S,f.i));
    S.adm[f.id]={st:'issued',day:D.T};RV.admNorm(D,S);L=led(S);const a0=L.bal[AI[1230]],x=RV.fixSubmit(D,S,{i:f.i,kind:'ex',why:'사후 승인',att:fa},'u2');RV.fixDecide(D,S,x.fid,'u1',1);L=led(S);
    ok(S.adm[f.id].f&&S.adm[f.id].f.amt===f.amt&&L.bal[AI[1230]]===a0&&RV.admRj(D,S).length===1,'이전 버전 처리 기록: 고정 금액 보충 후 재판정에도 장부 유지');}
  {const S=RV.newState();RV.authSync(D,S);RV.audit(D);}}
/* v0.8.4 — GPT 2차 검수 반영: 이전 버전 발행 기록의 금액 복원 · 이전 버전 BSP 객체의 통화 재검사 · 배분 나머지 귀속 · 해소된 ADM의 등록 취소 제한 */
{const AI=RV.AI,fa=[{id:'t1',nm:'영업 확인서.jpg',type:'image/jpeg',size:1200}],W=v=>Math.round(v).toLocaleString();
  const led=S=>{RV.ccSync(S,D.M0);RV.authSync(D,S);RV.admNorm(D,S);const L=RV.build(D,S);RV.admLedger(D,S,L);return L;},cl=S=>JSON.parse(JSON.stringify(S));
  /* 준비: 양식의 미등록 번호를 등록해 새로 생긴 적발(최초 판정에 없음) 1건 */
  const S0=RV.newState();RV.authSync(D,S0);{const X=RV.authExport(D),P=RV.authParse(X.text,D,S0);RV.authRegFile(D,S0,P.rows,'u9');}RV.authSync(D,S0);
  const f=RV.audit(D).find(q=>q.liable==='ADM'&&(q.rule==='auth'||q.rule==='fare'||q.rule==='foc')&&!D._fb.has(q.id)&&!RV.held(D,S0,q.i)&&RV.admState(D,S0,q).st==='new'),aid=D.AUTH[RV.auOf(D,f.i)].id,v=f.amt+f.fee;
  ok(!!f,'등록으로 새로 생긴 적발 '+f.id+' · '+aid+' · '+W(v)+'원');
  /* R2-01: 정정 결재까지 끝난 상태에서 고정 금액 없는 이전 버전 발행 기록을 불러옴 → 정정 이력을 제외한 재판정으로 금액 복원 */
  const Sa=cl(S0);RV.admSet(D,Sa,f,'issued');ok(Sa.adm[f.id].f.aid===aid,'발행 시 승인 번호를 기록에 고정 ('+aid+')');
  {const x=RV.fixSubmit(D,Sa,{i:f.i,kind:'ex',why:'사후 승인',att:fa},'u2');RV.fixDecide(D,Sa,x.fid,'u1',1);}const La=led(Sa);
  const Sb=cl(Sa);Sb.adm[f.id]={st:'issued',day:Sa.adm[f.id].day};const Lb=led(Sb),gb=RV.admAll(D,Sb).find(q=>q.id===f.id);
  ok(gb&&gb.rb&&gb.rj&&gb.rj.gone&&gb.amt===f.amt&&gb.fee===f.fee&&Lb.bal[AI[1230]]===La.bal[AI[1230]]&&Lb.bal[AI[4400]]===La.bal[AI[4400]]&&RV.admRj(D,Sb).some(q=>q.id===f.id),'R2-01 이전 버전 발행 기록 → 발행액 복원(이전 버전 기록 복원 표시) · 1230 · 4400 차이 0');
  ok(RV.audit(D).length===RV.audit(D).length&&!RV.audit(D).some(q=>q.id===f.id),'복원 뒤 현재 판정은 정정 반영 상태로 복귀');
  {const Sc=cl(Sb);RV.admNorm(D,Sc);ok(JSON.stringify(Sc.adm[f.id])===JSON.stringify(Sb.adm[f.id]),'복원은 한 번만(재계산 시 기록 그대로)');}
  /* R2-01: 어떤 판정으로도 찾을 수 없는 발행 기록 → 금액 확인 필요(0원) · 목록 · 후속 조치에 유지 */
  {const Sd=cl(S0),Ld0=led(Sd);let j=0;while(RV.audit(D).some(q=>q.i===j)||D._fb.has(j+'-tax'))j++;const id=j+'-tax';Sd.adm[id]={st:'issued',day:D.T};const Ld=led(Sd),g=RV.admAll(D,Sd).find(q=>q.id===id);
    ok(g&&g.unk&&g.amt===0&&Sd.adm[id].f.unk&&RV.admRj(D,Sd).some(q=>q.id===id)&&Ld.bal[AI[1230]]===Ld0.bal[AI[1230]]&&RV.verify(D,Sd,Ld).every(z=>z.ok),'R2-01 복원 불가 기록 → 「금액 확인 필요」로 후속 조치에 유지 · 장부 0원 · 검증 통과');}
  /* R2-05: 재판정으로 해소된 발행 ADM이 있으면 등록 취소 불가 — 철회 전 · 철회 후 모두(처리 이력 보존). 처리 이력이 없으면 가능 */
  {const Se=cl(S0);{const x=RV.fixSubmit(D,Se,{i:f.i,kind:'ex',why:'사후 승인',att:fa},'u2');RV.fixDecide(D,Se,x.fid,'u1',1);}led(Se);const free=!RV.authBusy(D,Se,aid);
    const b1=RV.authBusy(D,Sa,aid),g=RV.admAll(D,Sa).find(q=>q.id===f.id);RV.admSet(D,Sa,g,'withdrawn');led(Sa);const b2=RV.authBusy(D,Sa,aid);
    ok(free&&b1&&b2&&!RV.authUnreg(D,cl(Sa),aid),'R2-05 해소된 발행 ADM: 철회 전 · 철회 후 등록 취소 불가 · 처리 이력 없으면 가능');}
  RV.authSync(D,RV.newState());
  /* R2-03: 배분 나머지는 부호를 포함한 청구액 최대 판매처 */
  {const r=RV.plSplit(-33,{0:4705,1:4700,2:-11000}),q=RV.plSplit(1000,{0:333,1:333,2:334});ok(r[0]===98&&r[1]===97&&r[2]===-228&&q[0]+q[1]+q[2]===1000&&q[2]===334,'R2-03 배분 [4705 · 4700 · −11000] → [98 · 97 · −228] · 합계 보존');}
  /* R2-02: 이전 버전에서 저장한 BSP 객체(통화 검사 없음) → 저장된 행의 통화로 재검사 */
  {const S=RV.newState(),L=led(S),p=RV.bspPers(D,'BSPKR',5)[0],Bn=RV.bspParse(RV.bspExport(D,'BSPKR',p.key).text),k=Bn.rows.findIndex(r=>r.ty===Bn.rows.find(z=>z.ty!==Bn.rows[0].ty)?.ty)||0;
    const old=()=>{const b=cl(Bn);delete b.v;delete b.meta.cc;return b;},Bo=old();Bo.rows[k].cur='USD';const tk=Bo.rows[k].tk,R0=RV.bspRecon(D,S,L,Bn),R1=RV.bspRecon(D,S,L,Bo),row=R1.rows.find(z=>z.tk===tk&&z.ty===Bo.rows[k].ty);
    ok(Bn.v===2&&R0.skip===0&&R1.skip===1&&row&&row.k==='oo'&&RV.bspUp(Bo).meta.old&&RV.bspUp(Bo).iss.cur.n===1,'R2-02 이전 버전 BSP 객체: 통화 불일치 1행 제외 · 해당 항공권 BSP 기록 없음');
    const Bz=old();Bz.rows.forEach(r=>r.cur='');const Uz=RV.bspUp(Bz);ok(Uz.meta.curUnk&&Uz.meta.skip===0&&RV.bspUp(Bn)===Bn,'R2-02 통화 값이 모두 비어 있으면 재업로드 안내 · 신규 객체는 그대로');}}
/* v0.8.5 — GPT 3차 검수 반영: 발행일 당시 조건으로 복원 · 같은 금액 번호 정정 뒤 원래 번호 보호 · 금액 확인 필요 건의 종료 처리 · 외화 허용액 */
{const AI=RV.AI,fa=[{id:'t1',nm:'영업 확인서.jpg',type:'image/jpeg',size:1200}],W=v=>Math.round(v).toLocaleString(),cl=S=>JSON.parse(JSON.stringify(S));
  const led=S=>{RV.ccSync(S,D.M0);RV.authSync(D,S);RV.admNorm(D,S);const L=RV.build(D,S);RV.admLedger(D,S,L);return L;};
  const regAll=(S,back)=>{const X=RV.authExport(D),P=RV.authParse(X.text,D,S);RV.authRegFile(D,S,P.rows,'u9');if(back)for(const k in S.auth.rec)if(S.auth.rec[k].src==='file')S.auth.rec[k].reg=D.T-back;RV.authSync(D,S);};
  const rev=(S,id,pct,aday)=>{const row=RV.authRowOf(S.auth.rec[id]),X={};RV.AUTHF.AKEY.forEach((k,j)=>X[k]=String(row[j]));X.pct=String(pct);X.rev=id;X.att=fa;const c=RV.authSubmit(D,S,X,'u9','조건 변경');RV.authDecide(D,S,c.rid,'u3',1);if(aday!=null)S.auth.req[c.rid].aday=aday;RV.authSync(D,S);return c;};
  const exFix=(S,i)=>{const x=RV.fixSubmit(D,S,{i,kind:'ex',why:'사후 승인',att:fa},'u2');RV.fixDecide(D,S,x.fid,'u1',1);};
  /* R3-01: 조건 변경(운임율 98%)으로 생긴 승인 운임 미달 ADM 발행 → 조건 재변경(100%) → 정정 → 고정 금액 없는 이전 버전 기록 */
  {const S0=RV.newState();RV.authSync(D,S0);regAll(S0,3);let id=null,f=null;const ids=Object.keys(S0.auth.rec).filter(k=>S0.auth.rec[k].src==='file'&&S0.auth.rec[k].pct!=null).sort((a,b)=>(a==='GV-2611-101'?-1:b==='GV-2611-101'?1:0));
    for(const k of ids.slice(0,6)){const T=cl(S0);RV.authSync(D,T);rev(T,k,98);const g=RV.audit(D).find(q=>q.liable==='ADM'&&q.rule==='fare'&&!D._fb.has(q.id)&&D.AUTH[RV.auOf(D,q.i)].id===k&&!RV.held(D,T,q.i));if(g){id=k;f=g;break;}}
    if(!f)ok(true,'R3-01 해당 번호 없음(기준일 자료)');else{const mk=(d1,d2,d3)=>{const S=cl(S0);RV.authSync(D,S);rev(S,id,98,d1);const g=RV.audit(D).find(q=>q.id===f.id);RV.admSet(D,S,g,'issued');S.adm[f.id].day=d2;rev(S,id,100,d3);const h=RV.audit(D).find(q=>q.id===f.id);exFix(S,f.i);return {S,v:g.amt+g.fee,v2:h?h.amt+h.fee:0};};
      /* 같은 날: 98% 결재 · 발행 · 100% 결재가 모두 T → 발행 전후 구분 불가 */
      {const {S,v,v2}=mk(D.T,D.T,D.T),Lc=led(cl(S));delete S.adm[f.id].f;const La=led(S),ga=RV.admAll(D,S).find(q=>q.id===f.id);
        ok(v2!==v&&ga&&ga.unk&&ga.amt===0&&D._av[f.i]===6&&La.bal[AI[1230]]===Lc.bal[AI[1230]]-v,'R3-01 '+id+' '+f.id+': 발행일과 같은 날 조건 변경 → 금액 확인 필요(현재 조건 '+W(v2)+'원 자동 전기 안 함) · 판정 복귀');}
      /* 다른 날: 98% 결재 T−2 · 발행 T−1 · 100% 결재 T → 발행일 조건(98%)으로 복원 */
      {const {S,v,v2}=mk(D.T-2,D.T-1,D.T),Lc=led(cl(S));delete S.adm[f.id].f;const La=led(S),gb=RV.admAll(D,S).find(q=>q.id===f.id);
        ok(gb&&gb.rb&&!gb.unk&&gb.amt+gb.fee===v&&D._av[f.i]===6&&La.bal[AI[1230]]===Lc.bal[AI[1230]]&&La.bal[AI[4400]]===Lc.bal[AI[4400]],'R3-01 발행 다음 날 조건 변경 → 발행일 조건으로 '+W(v)+'원 복원(현재 조건 '+W(v2)+'원 아님) · 1230 · 4400 차이 0');}}
    RV.authSync(D,RV.newState());}
  /* R3-02: 적발 금액이 그대로인 번호 정정 뒤에도 발행 당시 번호는 등록 취소 불가 */
  {const S=RV.newState();RV.authSync(D,S);regAll(S);const f=RV.audit(D).find(q=>q.liable==='ADM'&&q.rule==='auth'&&!D._fb.has(q.id)&&!RV.held(D,S,q.i)&&D.AUTH[RV.auOf(D,q.i)].src==='file');
    if(!f)ok(true,'R3-02 해당 적발 없음');else{const id=D.AUTH[RV.auOf(D,f.i)].id;RV.admSet(D,S,f,'issued');const c=Object.assign({},S.auth.rec[id],{id:'GV-TEST-COPY'});RV.authRegFile(D,S,[c],'u1');RV.authSync(D,S);
      const x=RV.fixSubmit(D,S,{i:f.i,kind:'au',to:'GV-TEST-COPY',why:'번호 정정',att:fa},'u2');RV.fixDecide(D,S,x.fid,'u1',1);RV.authSync(D,S);const g=RV.admAll(D,S).find(q=>q.id===f.id);
      ok(g&&g.aid===id&&RV.authBusy(D,S,id)&&RV.authBusy(D,S,'GV-TEST-COPY')&&!RV.authUnreg(D,cl(S),id),'R3-02 번호 정정 뒤(금액 동일) 발행 당시 번호 '+id+' 등록 취소 불가 · admAll에 발행 당시 번호 전달');}
    RV.authSync(D,RV.newState());}
  /* R3-03: 금액 확인 필요 — 미수 상태는 철회(0원)만, 수금 완료 건은 환급 기록 불가 */
  {const S=RV.newState(),L0=led(S);let j=0;while(RV.audit(D).some(q=>q.i===j)||D._fb.has(j+'-fare'))j++;const id=j+'-fare';S.adm[id]={st:'done',day:D.T-20,cday:D.T-2};led(S);const g=RV.admAll(D,S).find(q=>q.id===id);
    const r1=RV.admSet(D,S,g,'withdrawn'),st1=S.adm[id].st,rf=S.adm[id].rfd;S.adm[id].st='issued';const r2=RV.admSet(D,S,g,'done'),st2=S.adm[id].st,r3=RV.admSet(D,S,g,'withdrawn'),L=led(S);
    ok(r1&&r1.err==='UNK'&&st1==='done'&&!rf&&r2&&r2.err==='UNK'&&st2==='issued'&&!r3&&S.adm[id].st==='withdrawn'&&S.adm[id].f.unk&&L.bal[AI[4400]]===L0.bal[AI[4400]],'R3-03 금액 확인 필요: 수금 완료 건 환급 · 미수 건 수금 기록 거부, 미수 건 철회만 0원으로 · 확인 필요 표시 유지');}
  /* R3-04: 외화 1행 — 총액 · 수수료를 각각 반올림한 순액 오차(최대 1단위)가 허용액 안 */
  {const rate=9.16,G=Math.round(1003/rate),C=Math.round(23/rate),d=Math.abs((G-C)*rate-980),t=Math.ceil(RV.bspRowTol(rate,1)+1);let worst=0;
    for(let g=1;g<=3000;g+=7)for(let c=0;c<g&&c<400;c+=13){const e=Math.abs((Math.round(g/rate)-Math.round(c/rate))*rate-(g-c));if(e>worst)worst=e;}
    ok(G===109&&C===3&&d>Math.ceil(rate*.5+1)&&d<=t&&worst<=rate+1e-9,'R3-04 BSPJP 1,003원 · 수수료 23원 · 9.16원/JPY: 순액 106 JPY 차이 '+d.toFixed(2)+'원 ≤ 허용 '+t+'원(이전 기준 '+Math.ceil(rate*.5+1)+'원 초과) · 최악 오차 '+worst.toFixed(2)+'원 ≤ 1단위');}}
/* v0.8.6 — GPT 4차 검수 반영: 현재 적발이 남아 있어도 발행일 기준 복원 · 금액 확인 필요 유지 · 다른 항공권의 발행 이후 정정 제외 */
{const AI=RV.AI,fa=[{id:'t1',nm:'영업 확인서.jpg',type:'image/jpeg',size:1200}],W=v=>Math.round(v).toLocaleString(),cl=S=>JSON.parse(JSON.stringify(S));
  const led=S=>{RV.ccSync(S,D.M0);RV.authSync(D,S);RV.admNorm(D,S);const L=RV.build(D,S);RV.admLedger(D,S,L);return L;};
  const rev=(S,id,pct,aday)=>{const row=RV.authRowOf(S.auth.rec[id]),X={};RV.AUTHF.AKEY.forEach((k,j)=>X[k]=String(row[j]));X.pct=String(pct);X.rev=id;X.att=fa;const c=RV.authSubmit(D,S,X,'u9','조건 변경');RV.authDecide(D,S,c.rid,'u3',1);if(aday!=null)S.auth.req[c.rid].aday=aday;RV.authSync(D,S);};
  const fix=(S,o,aday)=>{const x=RV.fixSubmit(D,S,Object.assign({why:'정정',att:fa},o),'u2');RV.fixDecide(D,S,x.fid,'u1',1);if(aday!=null)S.fix.req[x.fid].aday=aday;RV.authSync(D,S);return x.fid;};
  const old=(S,ids)=>{const T=cl(S);for(const id of ids)delete T.adm[id].f;return T;},amt=(S,id)=>{const g=RV.admAll(D,S).find(q=>q.id===id);return g?g.amt+g.fee:null;};
  const S0=RV.newState();RV.authSync(D,S0);{const X=RV.authExport(D),P=RV.authParse(X.text,D,S0);RV.authRegFile(D,S0,P.rows,'u9');for(const k in S0.auth.rec)if(S0.auth.rec[k].src==='file')S0.auth.rec[k].reg=D.T-5;}RV.authSync(D,S0);
  const nb=Object.keys(S0.auth.rec).find(k=>/^GV-\d{4}-101$/.test(k));
  if(!nb)ok(true,'R4-01 해당 번호 없음');else{
    /* R4-01 (가): 98% 결재 T−2 · 발행 T−1 · 99% · 100% 결재 T, 정정 없음(현재 적발 남음) → 발행일 조건 금액 */
    const Sa=cl(S0);RV.authSync(D,Sa);rev(Sa,nb,98,D.T-2);const f=RV.audit(D).find(q=>q.liable==='ADM'&&q.rule==='fare'&&RV.auOf(D,q.i)===D.AUTH.findIndex(A=>A&&A.id===nb)&&!D._fb.has(q.id));
    if(!f)ok(true,'R4-01 해당 적발 없음');else{const v=f.amt+f.fee;RV.admSet(D,Sa,f,'issued');Sa.adm[f.id].day=D.T-1;rev(Sa,nb,99,D.T);rev(Sa,nb,100,D.T);const g=RV.audit(D).find(q=>q.id===f.id),v2=g.amt+g.fee;
      const Lc=led(cl(Sa)),Ta=old(Sa,[f.id]),La=led(Ta),ga=RV.admAll(D,Ta).find(q=>q.id===f.id);
      ok(v2!==v&&ga.rb&&ga.amt+ga.fee===v&&La.bal[AI[1230]]===Lc.bal[AI[1230]]&&La.bal[AI[4400]]===Lc.bal[AI[4400]]&&RV.audit(D).some(q=>q.id===f.id),'R4-01 현재 적발이 남아 있어도 발행일 조건으로 '+W(v)+'원 복원(현재 '+W(v2)+'원 아님) · 1230 · 4400 차이 0');
      /* R4-01 (나): 같은 날 → 금액 확인 필요 → 예외 정정 취소로 적발이 다시 나타나도 확인 필요 유지 */
      const Sb=cl(S0);RV.authSync(D,Sb);rev(Sb,nb,98);const fb=RV.audit(D).find(q=>q.id===f.id);RV.admSet(D,Sb,fb,'issued');rev(Sb,nb,100);const fid=fix(Sb,{i:f.i,kind:'ex'});const Tb=old(Sb,[f.id]);const L0=led(Tb),u1=!!Tb.adm[f.id].f.unk;
      RV.fixRevoke(D,Tb,fid,'u1','시험');const L1=led(Tb),gb=RV.admAll(D,Tb).find(q=>q.id===f.id);
      ok(u1&&gb&&gb.unk&&gb.amt===0&&RV.audit(D).some(q=>q.id===f.id)&&L1.bal[AI[4400]]===L0.bal[AI[4400]],'R4-01 금액 확인 필요 건은 정정 취소로 현재 적발('+W(v2)+'원)이 다시 나타나도 확인 필요 유지 · 4400 변화 0');
      /* 한 이관에 발행일이 다른 두 기록: 98% 결재 T−4 · 발행 T−3 · 99% 결재 T−2 · 발행 T−1 · 100% 결재 T → 각 발행일 조건 */
      const Sc=cl(S0);RV.authSync(D,Sc);rev(Sc,nb,98,D.T-4);const k=RV.auOf(D,f.i),f1=RV.audit(D).find(q=>q.id===f.id),f2=RV.audit(D).find(q=>q.liable==='ADM'&&q.rule==='fare'&&RV.auOf(D,q.i)===k&&q.id!==f.id&&!D._fb.has(q.id));
      if(!f2)ok(true,'R4-01 두 번째 적발 없음');else{RV.admSet(D,Sc,f1,'issued');Sc.adm[f1.id].day=D.T-3;rev(Sc,nb,99,D.T-2);const g2=RV.audit(D).find(q=>q.id===f2.id),v1=f1.amt+f1.fee,w2=g2.amt+g2.fee;RV.admSet(D,Sc,g2,'issued');Sc.adm[f2.id].day=D.T-1;rev(Sc,nb,100,D.T);
        const Tc=old(Sc,[f1.id,f2.id]);led(Tc);ok(amt(Tc,f1.id)===v1&&amt(Tc,f2.id)===w2&&RV.authSync(D,Tc)===false&&RV.audit(D).some(q=>q.id===f2.id),'R4-01 발행일이 다른 두 기록을 한 번에 이관 → '+W(v1)+'원 · '+W(w2)+'원(각 발행일 조건)');}}}
  /* R4-02: 발권 한도 초과 ADM 발행(T−1) → 선순위 항공권 번호 정정(T) → 이전 버전 기록 → 발행일 판정(정정 제외)으로 복원, 현재 판정은 적합 */
  {const S=cl(S0);RV.authSync(D,S);const ov=RV.audit(D).filter(q=>q.liable==='ADM'&&q.rule==='auth'&&q.note.indexOf('발권 한도')>=0&&!D._fb.has(q.id)&&!RV.held(D,S,q.i)&&D.AUTH[RV.auOf(D,q.i)].src==='file');
    const f=ov.length?ov.reduce((a,b)=>RV.auOf(D,a.i)===RV.auOf(D,b.i)&&b.i<a.i?b:a):null;let done=false;
    if(f){const k=RV.auOf(D,f.i),v=f.amt+f.fee,to=D.AUTH.find(A=>A&&A.src!=='file'&&A.id!==D.AUTH[k].id).id;RV.audit(D);const peers=[];for(let j=0;j<D.n&&peers.length<4;j++)if(j!==f.i&&RV.auOf(D,j)===k&&D._av[j]===1)peers.push(j);
      for(const pj of peers){const T=cl(S);RV.authSync(D,T);RV.admSet(D,T,RV.audit(D).find(q=>q.id===f.id),'issued');T.adm[f.id].day=D.T-1;fix(T,{i:pj,kind:'au',to},D.T);RV.audit(D);if(D._av[f.i]!==1)continue;
        const Lc=led(cl(T)),To=old(T,[f.id]),L=led(To),g=RV.admAll(D,To).find(q=>q.id===f.id);RV.audit(D);
        ok(g&&g.rb&&g.amt+g.fee===v&&L.bal[AI[1230]]===Lc.bal[AI[1230]]&&L.bal[AI[4400]]===Lc.bal[AI[4400]]&&D._av[f.i]===1,'R4-02 '+D.AUTH[k].id+' '+f.id+': 선순위 항공권의 발행 이후 번호 정정을 제외해 '+W(v)+'원 복원 · 현재 판정 적합 · 1230 · 4400 차이 0');done=true;break;}}
    if(!done)ok(true,'R4-02 해당 사례 없음(기준일 자료)');}
  RV.authSync(D,RV.newState());}
/* v0.8.7 — GPT 5차 검수 반영: 같은 날 자기 번호 정정 · 발행 뒤 취소한 정정 · 같은 날 여러 정정의 중간 순서 */
{const AI=RV.AI,fa=[{id:'t1',nm:'영업 확인서.jpg',type:'image/jpeg',size:1200}],W=v=>Math.round(v).toLocaleString(),cl=S=>JSON.parse(JSON.stringify(S));
  const led=S=>{RV.ccSync(S,D.M0);RV.authSync(D,S);RV.admNorm(D,S);const L=RV.build(D,S);RV.admLedger(D,S,L);return L;};
  const rev=(S,id,pct,aday)=>{const row=RV.authRowOf(S.auth.rec[id]),X={};RV.AUTHF.AKEY.forEach((k,j)=>X[k]=String(row[j]));X.pct=String(pct);X.rev=id;X.att=fa;const c=RV.authSubmit(D,S,X,'u9','조건 변경');RV.authDecide(D,S,c.rid,'u3',1);if(aday!=null)S.auth.req[c.rid].aday=aday;RV.authSync(D,S);};
  const fix=(S,o,aday)=>{const x=RV.fixSubmit(D,S,Object.assign({why:'정정',att:fa},o),'u2');if(x.err)return null;RV.fixDecide(D,S,x.fid,'u1',1);if(aday!=null)S.fix.req[x.fid].aday=aday;RV.authSync(D,S);return x.fid;};
  const old=(S,ids)=>{const T=cl(S);for(const id of ids)delete T.adm[id].f;return T;},numOf=(S,i)=>{RV.authSync(D,S);return (D.AUTH[RV.auOf(D,i)]||{}).id;},same=(a,b)=>a.bal[AI[1230]]===b.bal[AI[1230]]&&a.bal[AI[4400]]===b.bal[AI[4400]];
  const S0=RV.newState();RV.authSync(D,S0);{const X=RV.authExport(D),P=RV.authParse(X.text,D,S0);RV.authRegFile(D,S0,P.rows,'u9');for(const k in S0.auth.rec)if(S0.auth.rec[k].src==='file')S0.auth.rec[k].reg=D.T-9;}RV.authSync(D,S0);
  const nb=Object.keys(S0.auth.rec).find(k=>/^GV-\d{4}-101$/.test(k)),C1='GV-TEST-COPY',C2='GV-TEST-COPY2';
  /* 준비: 원래 번호 98%(T−8 결재), 같은 조건의 사본 번호 두 개 — C1은 100%, C2는 98%. 모두 발행일 전에 확정 */
  const prep=()=>{const S=cl(S0);RV.authSync(D,S);rev(S,nb,98,D.T-8);const r=S.auth.rec[nb],mk=(id,pct)=>{const c=Object.assign({},r,{id,pct});delete c.crid;delete c.ver;return c;};RV.authRegFile(D,S,[mk(C1,100),mk(C2,98)],'u9');S.auth.rec[C1].reg=S.auth.rec[C2].reg=D.T-8;RV.authSync(D,S);return S;};
  const Sp=nb?prep():null,kb=nb?D.AUTH.findIndex(A=>A&&A.id===nb):-1,f0=nb?RV.audit(D).find(q=>q.liable==='ADM'&&q.rule==='fare'&&RV.auOf(D,q.i)===kb&&!D._fb.has(q.id)&&!RV.held(D,Sp,q.i)):null;
  if(!f0)ok(true,'R5-01 · R5-02 해당 적발 없음(기준일 자료)');else{const id=f0.id,i=f0.i,v0=f0.amt+f0.fee;
    /* R5-01: 발행일 당일 자기 번호를 100% 번호로 정정 → 발행 → 이전 버전 기록. 정정 전(98%) · 후(100%) 금액이 갈리고 순서를 알 수 없음 → 금액 확인 필요 */
    {const S=prep();fix(S,{i,kind:'au',to:C1});const f1=RV.audit(D).find(q=>q.id===id),v1=f1.amt+f1.fee;RV.admSet(D,S,f1,'issued');const Lc=led(cl(S)),T=old(S,[id]),L=led(T),g=RV.admAll(D,T).find(q=>q.id===id);
      ok(v1!==v0&&S.adm[id].f.aid===C1&&g.unk&&T.adm[id].f.amt===0&&L.bal[AI[1230]]===Lc.bal[AI[1230]]-v1&&numOf(T,i)===C1,'R5-01 같은 날 자기 번호 정정(정정 전 '+W(v0)+'원 · 후 '+W(v1)+'원) → 금액 확인 필요, '+W(v0)+'원 자동 전기 안 함 · 현재 번호 복귀');}
    /* 같은 날 자기 번호 정정이어도 금액이 같으면 복원하고, 발행 당시 번호 후보를 모두 등록 취소에서 보호 */
    {const S=prep();fix(S,{i,kind:'au',to:C2});const f1=RV.audit(D).find(q=>q.id===id);RV.admSet(D,S,f1,'issued');const Lc=led(cl(S)),T=old(S,[id]),L=led(T),u=T.adm[id].f;
      ok(f1.amt+f1.fee===v0&&u.rb&&!u.unk&&u.amt+u.fee===v0&&u.aids&&u.aids.includes(nb)&&u.aids.includes(C2)&&same(L,Lc)&&RV.authBusy(D,T,nb)&&RV.authBusy(D,T,C2)&&!RV.authUnreg(D,cl(T),nb),'R5-01 같은 날 번호 정정이어도 금액이 같으면('+W(v0)+'원) 복원 · 발행 당시 번호 후보('+nb+' · '+C2+') 모두 등록 취소 불가');}
    /* 양 끝(둘 다 미적용 · 둘 다 적용)은 금액이 같고 중간 순서만 다른 경우: 같은 날 100% 번호로 정정 → 다시 98% 번호로 정정. 중간(첫 정정만 적용)에 발행했을 수 있으므로 금액 확인 필요 */
    {const S=prep();fix(S,{i,kind:'au',to:C1});const m=RV.audit(D).find(q=>q.id===id),vm=m.amt+m.fee;fix(S,{i,kind:'au',to:C2});const f1=RV.audit(D).find(q=>q.id===id);RV.admSet(D,S,f1,'issued');const T=old(S,[id]);led(T);
      ok(f1.amt+f1.fee===v0&&vm!==v0&&T.adm[id].f.unk&&T.adm[id].f.amt===0&&numOf(T,i)===C2,'R5-03 같은 날 정정 2건의 양 끝은 '+W(v0)+'원으로 같지만 중간 순서는 '+W(vm)+'원 → 금액 확인 필요');}
    /* R5-02: 정정 결재 T−2 → 그 조건으로 발행 T−1 → 정정 취소 T. 발행일에는 정정이 유효 → 100% 번호 금액으로 복원, 현재 번호는 원래 번호로 */
    {const S=prep(),fid=fix(S,{i,kind:'au',to:C1},D.T-2),f1=RV.audit(D).find(q=>q.id===id),v1=f1.amt+f1.fee;RV.admSet(D,S,f1,'issued');S.adm[id].day=D.T-1;RV.fixRevoke(D,S,fid,'u1','시험');RV.authSync(D,S);
      const Lc=led(cl(S)),T=old(S,[id]),dirty=(RV.authSync(D,T),RV.admDirty(D,T,i,D.T-1)),L=led(T),u=T.adm[id].f;
      ok(dirty&&u.rb&&u.amt+u.fee===v1&&u.aid===C1&&same(L,Lc)&&numOf(T,i)===nb&&RV.audit(D).find(q=>q.id===id).amt+RV.audit(D).find(q=>q.id===id).fee===v0,'R5-02 발행 뒤 취소한 정정: 발행일 기준 '+W(v1)+'원 복원(현재 '+W(v0)+'원 아님) · 발행 당시 번호 '+C1+' · 1230 · 4400 차이 0 · 현재 번호 '+nb);}
    /* 발행 전에 이미 취소한 정정은 발행일 판정에 넣지 않음: 정정 T−4 → 취소 T−3 → 발행 T−1(원래 번호 조건) → 조건 변경 T */
    {const S=prep(),fid=fix(S,{i,kind:'au',to:C1},D.T-4);RV.fixRevoke(D,S,fid,'u1','시험');S.fix.req[fid].cday=D.T-3;RV.authSync(D,S);const f1=RV.audit(D).find(q=>q.id===id);RV.admSet(D,S,f1,'issued');S.adm[id].day=D.T-1;rev(S,nb,100,D.T);
      const Lc=led(cl(S)),T=old(S,[id]),L=led(T),u=T.adm[id].f;ok(f1.amt+f1.fee===v0&&u.rb&&u.amt+u.fee===v0&&u.aid===nb&&same(L,Lc),'R5-02 발행 전에 취소한 정정은 제외 → 원래 번호 조건 '+W(v0)+'원 복원');}}
  /* R5-03: 발권 한도 초과 ADM 발행일에 같은 번호의 이탈 · 유입 정정이 함께 있음 → 모든 조합(중간 순서 포함)으로 판정 */
  {const S=cl(S0);RV.authSync(D,S);const ov=RV.audit(D).filter(q=>q.liable==='ADM'&&q.rule==='auth'&&q.note.indexOf('발권 한도')>=0&&!D._fb.has(q.id)&&!RV.held(D,S,q.i)&&D.AUTH[RV.auOf(D,q.i)].src==='file');
    const f=ov.length?ov.reduce((a,b)=>RV.auOf(D,a.i)===RV.auOf(D,b.i)&&b.i<a.i?b:a):null;let done=false;
    if(f){const k=RV.auOf(D,f.i),nk=D.AUTH[k].id,v=f.amt+f.fee,to=D.AUTH.find(A=>A&&A.src!=='file'&&A.id!==nk).id;RV.audit(D);const out=[],inn=[];
      for(let j=0;j<f.i&&(out.length<4||inn.length<6);j++){if(RV.held(D,S,j))continue;if(RV.auOf(D,j)===k&&D._av[j]===1&&out.length<4)out.push(j);else if(RV.auOf(D,j)!==k&&D._av[j]===1&&D.AUTH[RV.auOf(D,j)].id===to&&inn.length<6)inn.push(j);}
      /* 이탈 1건만 적용하면 적발이 없어지는 선순위 항공권과, 함께 적용하면 적발이 되살아나는 유입 항공권을 찾는다 */
      for(const pj of out){if(done)break;const T1=cl(S);RV.authSync(D,T1);RV.admSet(D,T1,RV.audit(D).find(q=>q.id===f.id),'issued');if(!fix(T1,{i:pj,kind:'au',to}))continue;RV.audit(D);if(D._av[f.i]!==1)continue;
        for(const qj of inn){const T2=cl(T1);RV.authSync(D,T2);if(!fix(T2,{i:qj,kind:'au',to:nk}))continue;const g2=RV.audit(D).find(q=>q.id===f.id);if(!g2||g2.amt+g2.fee!==v)continue;
          const Lc=led(cl(T2)),To=old(T2,[f.id]),L=led(To),u=To.adm[f.id].f;
          ok(u.rb&&!u.unk&&u.amt+u.fee===v&&same(L,Lc),'R5-03 '+nk+' '+f.id+': 같은 날 이탈 · 유입 정정 — 이탈만 적용한 순서에는 적발이 없어 발행 시점이 될 수 없고, 적발이 있는 모든 순서에서 '+W(v)+'원 → 복원 · 1230 · 4400 차이 0');
          /* 같은 날 관련 정정이 3건을 넘으면 조합을 확인하지 않고 금액 확인 필요 */
          const T3=cl(T2);RV.authSync(D,T3);let n=2;for(const j of out){if(j===pj||n>=4)continue;if(fix(T3,{i:j,kind:'au',to}))n++;}for(const j of inn){if(j===qj||n>=4)continue;if(fix(T3,{i:j,kind:'au',to:nk}))n++;}
          if(n>=4){const Tk=old(T3,[f.id]);led(Tk);ok(Tk.adm[f.id].f.unk&&Tk.adm[f.id].f.amt===0,'R5-03 같은 날 관련 정정 '+n+'건(3건 초과) → 조합을 확인할 수 없어 금액 확인 필요');}else ok(true,'R5-03 3건 초과 사례 없음');
          done=true;break;}}}
    if(!done)ok(true,'R5-03 해당 사례 없음(기준일 자료)');}
  /* 보강: 최초 판정에 있던 적발을 발행 전에 다른 번호로 정정한 뒤 발행 → 변경이 없으면 현재 판정(= 발행일 판정)으로 보충. 발행 당시 번호는 정정한 번호 */
  {const S=cl(S0);RV.authSync(D,S);let done=false,n=0;
    for(const b of D._fb.values()){if(done||n>=8)break;if(b.liable!=='ADM'||b.rule!=='auth'||RV.held(D,S,b.i)||RV.admState(D,S,b).st!=='new'||!nb)continue;n++;const T=cl(S);RV.authSync(D,T);if(!fix(T,{i:b.i,kind:'au',to:nb},D.T-2))continue;const g=RV.audit(D).find(q=>q.id===b.id);if(!g||g.liable!=='ADM')continue;
      RV.admSet(D,T,g,'issued');T.adm[b.id].day=D.T-1;const Lc=led(cl(T)),To=old(T,[b.id]),L=led(To),u=To.adm[b.id].f;
      ok(u.aid===nb&&u.note===g.note&&u.amt===g.amt&&u.fee===g.fee&&!u.rb&&same(L,Lc),'보강 최초 판정에 있던 '+b.id+': 발행 전 번호 정정 뒤 발행 → 현재 판정으로 보충 · 발행 당시 번호 '+nb+'(최초 판정의 번호 아님)');done=true;}
    if(!done)ok(true,'보강 해당 사례 없음(기준일 자료)');}
  RV.authSync(D,RV.newState());}
/* v0.8.8 — GPT 6차 검수 반영: 이전 버전이 이관한 기록의 재확정(출처 · 규칙 버전) · 발행일에 적용될 수 있었던 번호만 조건 변경 판단 · 금액과 번호의 분리 */
{const AI=RV.AI,fa=[{id:'t1',nm:'영업 확인서.jpg',type:'image/jpeg',size:1200}],W=v=>Math.round(v).toLocaleString(),cl=S=>JSON.parse(JSON.stringify(S));
  const led=S=>{RV.ccSync(S,D.M0);RV.authSync(D,S);RV.admNorm(D,S);const L=RV.build(D,S);RV.admLedger(D,S,L);return L;};
  const rev=(S,id,pct,aday)=>{const row=RV.authRowOf(S.auth.rec[id]),X={};RV.AUTHF.AKEY.forEach((k,j)=>X[k]=String(row[j]));X.pct=String(pct);X.rev=id;X.att=fa;const c=RV.authSubmit(D,S,X,'u9','조건 변경');RV.authDecide(D,S,c.rid,'u3',1);if(aday!=null)S.auth.req[c.rid].aday=aday;RV.authSync(D,S);};
  const fix=(S,o,aday)=>{const x=RV.fixSubmit(D,S,Object.assign({why:'정정',att:fa},o),'u2');if(x.err)return null;RV.fixDecide(D,S,x.fid,'u1',1);if(aday!=null)S.fix.req[x.fid].aday=aday;RV.authSync(D,S);return x.fid;};
  const numOf=(S,i)=>{RV.authSync(D,S);return (D.AUTH[RV.auOf(D,i)]||{}).id;},same=(a,b)=>a.bal[AI[1230]]===b.bal[AI[1230]]&&a.bal[AI[4400]]===b.bal[AI[4400]],sum=f=>f.amt+f.fee;
  /* 이전 버전이 남긴 모양의 고정 기록: 출처 · 규칙 버전 표시 없음 */
  const bare=(f,aid,x)=>Object.assign({i:f.i,rule:f.rule,exp:f.exp,act:f.act,amt:f.amt,fee:f.fee,day:f.day,note:f.note,aid},x);
  const S0=RV.newState();RV.authSync(D,S0);{const X=RV.authExport(D),P=RV.authParse(X.text,D,S0);RV.authRegFile(D,S0,P.rows,'u9');for(const k in S0.auth.rec)if(S0.auth.rec[k].src==='file')S0.auth.rec[k].reg=D.T-9;}RV.authSync(D,S0);
  const nb=Object.keys(S0.auth.rec).find(k=>/^GV-\d{4}-101$/.test(k)),C1='GV-TEST-COPY';
  const prep=()=>{const S=cl(S0);RV.authSync(D,S);rev(S,nb,98,D.T-8);const c=Object.assign({},S.auth.rec[nb],{id:C1,pct:100});delete c.crid;delete c.ver;RV.authRegFile(D,S,[c],'u9');S.auth.rec[C1].reg=D.T-8;RV.authSync(D,S);return S;};
  const Sp=nb?prep():null,kb=nb?D.AUTH.findIndex(A=>A&&A.id===nb):-1,f0=nb?RV.audit(D).find(q=>q.liable==='ADM'&&q.rule==='fare'&&RV.auOf(D,q.i)===kb&&!D._fb.has(q.id)&&!RV.held(D,Sp,q.i)):null;
  if(!f0)ok(true,'R6 해당 적발 없음(기준일 자료)');else{const id=f0.id,i=f0.i,v0=sum(f0);
    /* 발행 시 고정한 기록에는 출처 표시(o='i')가 붙고, 이후 어떤 변경이 있어도 이관 점검이 건드리지 않음 */
    {const S=prep();RV.admSet(D,S,RV.audit(D).find(q=>q.id===id),'issued');S.adm[id].day=D.T-1;const z=cl(S.adm[id].f);rev(S,nb,100,D.T);fix(S,{i,kind:'ex'});RV.authSync(D,S);const n=RV.admNorm(D,S);
      ok(z.o==='i'&&z.rv===RV.ADM_RV&&n===0&&JSON.stringify(S.adm[id].f)===JSON.stringify(z),'R6-01 발행 시 고정한 기록: 출처 표시(o=i) · 이관 점검 대상 아님');}
    /* R6-01 (가): 정정 T−2 → 발행 T−1(100% 번호) → 취소 T. 이전 버전이 현재 판정(98% 원래 번호)으로 채워 둔 기록 — 기록된 번호는 발행일에 적용될 수 없었으므로 발행 시 고정한 기록이 아님 → 다시 확정 */
    {const S=prep(),fid=fix(S,{i,kind:'au',to:C1},D.T-2),f1=RV.audit(D).find(q=>q.id===id),v1=sum(f1);RV.admSet(D,S,f1,'issued');S.adm[id].day=D.T-1;RV.fixRevoke(D,S,fid,'u1','시험');RV.authSync(D,S);
      const Lc=led(cl(S)),T=cl(S);T.adm[id].f=bare(RV.audit(D).find(q=>q.id===id),nb);const w0=sum(T.adm[id].f),L=led(T),u=T.adm[id].f;
      ok(w0===v0&&v1!==v0&&sum(u)===v1&&u.aid===C1&&u.rb&&u.o==='m'&&u.rv===RV.ADM_RV&&same(L,Lc)&&RV.admNorm(D,T)===0,'R6-01 이전 버전이 '+W(w0)+'원 · '+nb+'로 채운 기록 → 발행일 판정 '+W(v1)+'원 · '+C1+'로 다시 확정 · 1230 · 4400 차이 0 · 재실행 시 변경 없음');}
    /* R6-01 (나): 같은 날 번호 정정 → 발행. 이전 버전 규칙이 복원(rb)한 기록 → 현재 규칙으로 다시 확정 → 금액 확인 필요, 번호 후보는 유지 */
    {const S=prep();fix(S,{i,kind:'au',to:C1});const f1=RV.audit(D).find(q=>q.id===id),v1=sum(f1);RV.admSet(D,S,f1,'issued');const Lc=led(cl(S)),T=cl(S);T.adm[id].f=bare(f0,nb,{rb:1});const L=led(T),u=T.adm[id].f;
      ok(u.unk&&u.amt===0&&u.aids&&u.aids.includes(nb)&&u.aids.includes(C1)&&L.bal[AI[1230]]===Lc.bal[AI[1230]]-v1&&RV.authBusy(D,T,nb)&&RV.authBusy(D,T,C1),'R6-01 이전 버전 규칙이 복원한 '+W(v0)+'원(rb) → 현재 규칙으로 다시 확정: 금액 확인 필요 · 번호 후보 둘 다 등록 취소 불가');}
    /* R6-01 (다): 출처를 알 수 없고 번호도 모순되지 않는 기록의 금액이 발행일 판정과 다름 → 덮어쓰지 않고 「발행 문서 대조 필요」 */
    {const S=prep();RV.admSet(D,S,RV.audit(D).find(q=>q.id===id),'issued');S.adm[id].day=D.T-1;rev(S,nb,100,D.T);const g=RV.audit(D).find(q=>q.id===id),v2=sum(g),T=cl(S);T.adm[id].f=bare(g,nb);const L1=led(cl(T)),L=led(T),u=T.adm[id].f,a=RV.admAll(D,T).find(q=>q.id===id);
      ok(v2!==v0&&sum(u)===v2&&u.o==='?'&&u.chk&&u.chk.amt+u.chk.fee===v0&&a.chk&&RV.admRj(D,T).some(q=>q.id===id)&&same(L,L1),'R6-01 출처 불명 기록 '+W(v2)+'원 ≠ 발행일 판정 '+W(v0)+'원 → 저장 금액 유지 · 「발행 문서 대조 필요」로 후속 조치에 표시');
      /* 같은 상황에서 저장 금액이 발행일 판정과 같으면 표시 없이 확인만 */
      const T2=cl(S);T2.adm[id].f=bare(f0,nb);led(T2);const u2=T2.adm[id].f;ok(sum(u2)===v0&&u2.o==='?'&&!u2.chk&&!u2.rb&&!RV.admRj(D,T2).some(q=>q.id===id&&q.chk),'R6-01 출처 불명 기록이 발행일 판정과 같으면 그대로(대조 표시 없음)');}
    /* R6-02: 발행 T−1(원래 번호 98%) · 같은 날 100% 번호의 조건 변경 · 그 번호로 옮기는 정정은 T → 발행일에 적용될 수 없었던 번호의 조건 변경은 무관 → 복원 */
    {const S=prep();RV.admSet(D,S,RV.audit(D).find(q=>q.id===id),'issued');S.adm[id].day=D.T-1;rev(S,C1,99,D.T-1);fix(S,{i,kind:'au',to:C1},D.T);const Lc=led(cl(S)),T=cl(S);delete T.adm[id].f;const L=led(T),u=T.adm[id].f;
      ok(u.rb&&!u.unk&&sum(u)===v0&&u.aid===nb&&!u.aids&&same(L,Lc)&&numOf(T,i)===C1,'R6-02 발행 뒤에야 쓰는 번호의 같은 날 조건 변경은 무관 → '+W(v0)+'원 복원 · 1230 · 4400 차이 0 · 현재 번호 '+C1);}
    /* R6-03: 정정 T−2 → 발행 T−1 + 같은 날 그 번호의 조건 변경 → 정정 취소 T. 금액은 확인 필요, 발행 당시 번호는 확정 → 등록 취소 불가 */
    {const S=prep(),fid=fix(S,{i,kind:'au',to:C1},D.T-2);RV.admSet(D,S,RV.audit(D).find(q=>q.id===id),'issued');S.adm[id].day=D.T-1;rev(S,C1,99,D.T-1);RV.fixRevoke(D,S,fid,'u1','시험');RV.authSync(D,S);const T=cl(S);delete T.adm[id].f;led(T);const u=T.adm[id].f;
      ok(u.unk&&u.amt===0&&u.aid===C1&&RV.authBusy(D,T,C1)&&!RV.authUnreg(D,cl(T),C1)&&numOf(T,i)===nb,'R6-03 금액은 확인 필요(같은 날 조건 변경)여도 발행 당시 번호 '+C1+' 확정 → 등록 취소 불가 · 현재 번호 '+nb);}}
  RV.authSync(D,RV.newState());}
/* v0.8.9 — GPT 7차 검수 반영: 번호 후보의 날짜 적합성(정정 건수와 무관) · 같은 날 조건 변경을 경우로 나눠 판정 · 번호 미적용 상태와 실번호 후보 */
{const AI=RV.AI,fa=[{id:'t1',nm:'영업 확인서.jpg',type:'image/jpeg',size:1200}],W=v=>Math.round(v).toLocaleString(),cl=S=>JSON.parse(JSON.stringify(S));
  const led=S=>{RV.ccSync(S,D.M0);RV.authSync(D,S);RV.admNorm(D,S);const L=RV.build(D,S);RV.admLedger(D,S,L);return L;};
  const rev=(S,id,pct,aday)=>{const row=RV.authRowOf(S.auth.rec[id]),X={};RV.AUTHF.AKEY.forEach((k,j)=>X[k]=String(row[j]));X.pct=String(pct);X.rev=id;X.att=fa;const c=RV.authSubmit(D,S,X,'u9','조건 변경');RV.authDecide(D,S,c.rid,'u3',1);if(aday!=null)S.auth.req[c.rid].aday=aday;RV.authSync(D,S);};
  const fix=(S,o,aday)=>{const x=RV.fixSubmit(D,S,Object.assign({why:'정정',att:fa},o),'u2');if(x.err)return null;RV.fixDecide(D,S,x.fid,'u1',1);if(aday!=null)S.fix.req[x.fid].aday=aday;RV.authSync(D,S);return x.fid;};
  const reg=(S,from,nid,x,day)=>{const c=Object.assign({},S.auth.rec[from],{id:nid},x);delete c.crid;delete c.ver;RV.authRegFile(D,S,[c],'u9');S.auth.rec[nid].reg=day;RV.authSync(D,S);};
  const same=(a,b)=>a.bal[AI[1230]]===b.bal[AI[1230]]&&a.bal[AI[4400]]===b.bal[AI[4400]],sum=f=>f.amt+f.fee;
  const S0=RV.newState();RV.authSync(D,S0);{const X=RV.authExport(D),P=RV.authParse(X.text,D,S0);RV.authRegFile(D,S0,P.rows,'u9');for(const k in S0.auth.rec)if(S0.auth.rec[k].src==='file')S0.auth.rec[k].reg=D.T-9;}RV.authSync(D,S0);
  const nb=Object.keys(S0.auth.rec).find(k=>/^GV-\d{4}-101$/.test(k)),C1='GV-TEST-COPY',C3='GV-TEST-OTHER',C4='GV-TEST-FUTURE',PC='PR-ONLY-CAND';
  const prep=()=>{const S=cl(S0);RV.authSync(D,S);rev(S,nb,98,D.T-8);reg(S,nb,C1,{pct:100},D.T-8);return S;};
  const Sp=nb?prep():null,kb=nb?D.AUTH.findIndex(A=>A&&A.id===nb):-1,f0=nb?RV.audit(D).find(q=>q.liable==='ADM'&&q.rule==='fare'&&RV.auOf(D,q.i)===kb&&!D._fb.has(q.id)&&!RV.held(D,Sp,q.i)):null;
  if(!f0)ok(true,'R7-01 · R7-02 해당 적발 없음(기준일 자료)');else{const id=f0.id,i=f0.i,v0=sum(f0);
    /* R7-01: 발행일 T−1에 번호 정정 5건(경우가 많아 금액 확인 필요) + 다음 날 등록한 번호로 정정 · 취소 → 다음 날 등록한 번호는 후보가 아님 → 등록 취소 가능 */
    {const S=prep();RV.admSet(D,S,RV.audit(D).find(q=>q.id===id),'issued');S.adm[id].day=D.T-1;for(let k=0;k<5;k++)fix(S,{i,kind:'au',to:k%2?nb:C1},D.T-1);reg(S,nb,C4,{pct:100},D.T);const fid=fix(S,{i,kind:'au',to:C4},D.T);RV.fixRevoke(D,S,fid,'u1','시험');RV.authSync(D,S);
      const T=cl(S);delete T.adm[id].f;led(T);const u=T.adm[id].f,a=u.aids||[u.aid];RV.authSync(D,T);
      ok(u.unk&&u.amt===0&&a.includes(nb)&&a.includes(C1)&&!a.includes(C4)&&!RV.authBusy(D,T,C4)&&RV.authUnreg(D,cl(T),C4)===true&&RV.authBusy(D,T,C1)&&RV.authBusy(D,T,nb),'R7-01 같은 날 정정 5건: 금액 확인 필요 · 번호 후보는 발행일에 적용될 수 있었던 '+nb+' · '+C1+'만 — 다음 날 등록한 '+C4+'는 등록 취소 가능');}
    /* R7-02: 발행(원래 번호 98%)과 같은 날, 이 항공권의 판매처를 허용하지 않는 번호의 운임율 변경 + 그 번호로 정정. 그 번호에서는 변경 전후 모두 운임 미달 ADM이 나올 수 없음 → 복원 */
    {const S=prep(),ag=D.ag[i];reg(S,nb,C3,{ag:ag?ag-1:ag+1,pct:100},D.T-8);RV.admSet(D,S,RV.audit(D).find(q=>q.id===id),'issued');rev(S,C3,99);fix(S,{i,kind:'au',to:C3});const now=RV.audit(D).filter(q=>q.i===i).map(q=>q.rule).join(),Lc=led(cl(S)),T=cl(S);delete T.adm[id].f;const L=led(T),u=T.adm[id].f;
      ok(now==='auth'&&u.rb&&!u.unk&&sum(u)===v0&&u.aid===nb&&same(L,Lc),'R7-02 같은 날 조건 변경한 번호에서는 운임 미달 ADM이 나올 수 없음(판매처 조건 위반) → '+W(v0)+'원 복원 · 1230 · 4400 차이 0');}
    /* 같은 날 조건 변경이 그 유형의 금액을 실제로 가르면 금액 확인 필요 — 정정 T−2(유효) · 발행 T−1 · 같은 날 그 번호 100 → 99% */
    {const S=prep();fix(S,{i,kind:'au',to:C1},D.T-2);RV.admSet(D,S,RV.audit(D).find(q=>q.id===id),'issued');S.adm[id].day=D.T-1;const v1=sum(S.adm[id].f);rev(S,C1,99,D.T-1);const v2=sum(RV.audit(D).find(q=>q.id===id)),T=cl(S);delete T.adm[id].f;led(T);const u=T.adm[id].f;
      ok(v1!==v2&&u.unk&&u.amt===0&&u.aid===C1,'R7-02 같은 날 조건 변경 전후 금액이 다르면('+W(v1)+'원 · '+W(v2)+'원) 금액 확인 필요 · 번호는 '+C1+' 확정');}
    /* 같은 날 조건 변경이 금액을 바꾸지 않으면(발권 한도만 변경) 복원 */
    {const S=prep();RV.admSet(D,S,RV.audit(D).find(q=>q.id===id),'issued');S.adm[id].day=D.T-1;const row=RV.authRowOf(S.auth.rec[nb]),X={};RV.AUTHF.AKEY.forEach((k,j)=>X[k]=String(row[j]));X.max=String((S.auth.rec[nb].max||0)+500);X.rev=nb;X.att=fa;const c=RV.authSubmit(D,S,X,'u9','한도 변경');
      if(c.err)ok(true,'R7-02 한도 변경 기안 불가(기준일 자료)');else{RV.authDecide(D,S,c.rid,'u3',1);S.auth.req[c.rid].aday=D.T-1;RV.authSync(D,S);rev(S,nb,100,D.T);const Lc=led(cl(S)),T=cl(S);delete T.adm[id].f;const L=led(T),u=T.adm[id].f;
        ok(u.rb&&!u.unk&&sum(u)===v0&&same(L,Lc),'R7-02 같은 날 조건 변경이 금액을 바꾸지 않으면(발권 한도만 변경) '+W(v0)+'원 복원 · 차이 0');}}}
  /* R7-03: 번호가 없는 항공권(공시 운임 미달)을 같은 날 100% 공시 운임 번호로 정정 → 발행 → 정정 취소. 번호 미적용 · 실번호 두 상태의 금액이 같음 → 복원 + 실번호 후보 보존 */
  {const S=cl(S0);RV.authSync(D,S);let done=false,n=0;
    for(const b of D._fb.values()){if(done||n>=6)break;if(b.liable!=='ADM'||b.rule!=='fare'||D.au[b.i]||RV.held(D,S,b.i)||RV.admState(D,S,b).st!=='new'||D.it[b.i]!==0)continue;n++;
      const T=cl(S);RV.authSync(D,T);const src=Object.keys(T.auth.rec)[0];reg(T,src,PC,{ty:'PR',cls:RV.CLS[D.ci[b.i]].c,conts:null,rt:null,ag:null,agt:RV.AG[D.ag[b.i]].t,fb:'P',pct:100,max:0,emb:0,from:D.T-2000,to:D.T+2000},D.T-8);
      const fid=fix(T,{i:b.i,kind:'au',to:PC});if(!fid)continue;const g=RV.audit(D).find(q=>q.id===b.id);if(!g||sum(g)!==sum(b))continue;RV.admSet(D,T,g,'issued');RV.fixRevoke(D,T,fid,'u1','시험');RV.authSync(D,T);
      const Lc=led(cl(T)),To=cl(T);delete To.adm[b.id].f;const L=led(To),u=To.adm[b.id].f;RV.authSync(D,To);
      ok(u.rb&&sum(u)===sum(b)&&u.aid===''&&u.aids&&u.aids.length===1&&u.aids[0]===PC&&same(L,Lc)&&RV.authBusy(D,To,PC)&&!RV.authUnreg(D,cl(To),PC),'R7-03 '+b.id+': 번호 미적용 · '+PC+' 모두 '+W(sum(b))+'원 → 복원 · 실번호 후보 보존 → 등록 취소 불가');done=true;}
    if(!done)ok(true,'R7-03 해당 사례 없음(기준일 자료)');}
  RV.authSync(D,RV.newState());}
/* v0.8.10 — GPT 8차 검수 반영: 신청 규칙으로 불가능한 순서 제외 · 경우의 수 순환 · v0.8.3 기록의 번호 · 가상 과거분 후속 처리의 번호 · 요청 번호 999 → 1000 */
{const AI=RV.AI,fa=[{id:'t1',nm:'영업 확인서.jpg',type:'image/jpeg',size:1200}],W=v=>Math.round(v).toLocaleString(),cl=S=>JSON.parse(JSON.stringify(S));
  const led=S=>{RV.ccSync(S,D.M0);RV.authSync(D,S);RV.admNorm(D,S);const L=RV.build(D,S);RV.admLedger(D,S,L);return L;};
  const rev=(S,id,o,aday)=>{const row=RV.authRowOf(S.auth.rec[id]),X={};RV.AUTHF.AKEY.forEach((k,j)=>X[k]=String(row[j]));for(const k in o)X[k]=String(o[k]);X.rev=id;X.att=fa;const c=RV.authSubmit(D,S,X,'u9','조건 변경');RV.authDecide(D,S,c.rid,'u3',1);if(aday!=null)S.auth.req[c.rid].aday=aday;RV.authSync(D,S);};
  const fix=(S,o,aday)=>{const x=RV.fixSubmit(D,S,Object.assign({why:'정정',att:fa},o),'u2');if(x.err)return null;RV.fixDecide(D,S,x.fid,'u1',1);if(aday!=null)S.fix.req[x.fid].aday=aday;RV.authSync(D,S);return x.fid;};
  const reg=(S,from,nid,x,day)=>{const c=Object.assign({},S.auth.rec[from],{id:nid},x);delete c.crid;delete c.ver;RV.authRegFile(D,S,[c],'u9');S.auth.rec[nid].reg=day;RV.authSync(D,S);};
  const same=(a,b)=>a.bal[AI[1230]]===b.bal[AI[1230]]&&a.bal[AI[4400]]===b.bal[AI[4400]],sum=f=>f.amt+f.fee,numOf=(S,i)=>{RV.authSync(D,S);return (D.AUTH[RV.auOf(D,i)]||{}).id||'';};
  const S0=RV.newState();RV.authSync(D,S0);{const X=RV.authExport(D),P=RV.authParse(X.text,D,S0);RV.authRegFile(D,S0,P.rows,'u9');for(const k in S0.auth.rec)if(S0.auth.rec[k].src==='file')S0.auth.rec[k].reg=D.T-9;}RV.authSync(D,S0);
  const nb=Object.keys(S0.auth.rec).find(k=>/^GV-\d{4}-101$/.test(k)),C1='GV-TEST-COPY',C3='GV-TEST-OTHER';
  const prep=()=>{const S=cl(S0);RV.authSync(D,S);rev(S,nb,{pct:98},D.T-8);reg(S,nb,C1,{pct:100,max:0},D.T-8);reg(S,nb,C3,{pct:98,max:0},D.T-8);return S;};
  const Sp=nb?prep():null,kb=nb?D.AUTH.findIndex(A=>A&&A.id===nb):-1,f0=nb?RV.audit(D).find(q=>q.liable==='ADM'&&q.rule==='fare'&&RV.auOf(D,q.i)===kb&&!D._fb.has(q.id)&&!RV.held(D,Sp,q.i)):null;
  if(!f0)ok(true,'R8 해당 적발 없음(기준일 자료)');else{const id=f0.id,i=f0.i,v0=sum(f0);
    /* R8-05: 요청 순번 998에서 시작 — T−2에 FX-…-999(100% 번호) → 같은 날 FX-…-1000(98% 번호)로 재정정 → 마지막 결재(98% 번호)가 적용돼야 함 */
    {const S=prep();S.fix.seq=998;const a=fix(S,{i,kind:'au',to:C1},D.T-2),b=fix(S,{i,kind:'au',to:C3},D.T-2),cur=numOf(S,i),g=RV.audit(D).find(q=>q.id===id);RV.admSet(D,S,g,'issued');S.adm[id].day=D.T-1;
      const T=cl(S);delete T.adm[id].f;led(T);const u=T.adm[id].f;
      ok(/-999$/.test(a)&&/-1000$/.test(b)&&cur===C3&&sum(g)===v0&&u.unk&&u.amt===0&&(u.aids||[]).includes(C1)&&(u.aids||[]).includes(C3)&&RV.reqSeq(b)>RV.reqSeq(a),'R8-05 요청 번호 999 → 1000: 현재 판정은 숫자 순서(마지막 결재 '+C3+' · '+W(v0)+'원). 이전 버전 발행 기록은 문자열 순서('+C1+')도 가능 → 금액 확인 필요 · 후보 둘 다(v0.9.1, GPT 11차 R11-01)');}
    /* R8-02: 같은 날 두 번호를 오가는 정정 32건 → 경우의 수 한도 초과 → 금액 확인 필요 · 번호 후보 둘 다(1<<32 순환으로 정정을 모두 뺀 경우만 보던 문제) */
    for(const nf of [4,31,32,33]){const S=prep();let first=null;for(let k=0;k<nf;k++){const f1=fix(S,{i,kind:'au',to:k%2?C3:C1});if(k===0){first=RV.audit(D).find(q=>q.id===id);RV.admSet(D,S,first,'issued');}}
      const T=cl(S);delete T.adm[id].f;led(T);const u=T.adm[id].f,a=u.aids||[u.aid];ok(u.unk&&u.amt===0&&a.includes(C1)&&a.includes(C3)&&a.includes(nb),'R8-02 같은 날 정정 '+nf+'건 → 경우의 수 한도 초과 → 금액 확인 필요 · 번호 후보 '+a.length+'개(발행 번호 '+C1+' 포함)');}}
  /* R8-03: v0.8.3이 고정한 기록(aid 항목 없음) — 정정 T−2(100% 번호) · 발행 T−1 · 취소 T. 금액은 그대로, 발행 당시 번호를 보충해 등록 취소를 막음 */
  if(f0){const id=f0.id,i=f0.i;const S=prep(),fid=fix(S,{i,kind:'au',to:C1},D.T-2),g=RV.audit(D).find(q=>q.id===id),v1=sum(g);RV.admSet(D,S,g,'issued');S.adm[id].day=D.T-1;RV.fixRevoke(D,S,fid,'u1','시험');RV.authSync(D,S);
    const Lc=led(cl(S)),T=cl(S),z=T.adm[id].f;T.adm[id].f={i:z.i,rule:z.rule,exp:z.exp,act:z.act,amt:z.amt,fee:z.fee,day:z.day,note:z.note};const L=led(T),u=T.adm[id].f;RV.authSync(D,T);
    ok(sum(u)===v1&&u.aid===C1&&u.o==='?'&&same(L,Lc)&&RV.authBusy(D,T,C1)&&!RV.authUnreg(D,cl(T),C1)&&numOf(T,i)===nb,'R8-03 v0.8.3 기록(번호 없음): 금액 '+W(v1)+'원 유지 · 발행 당시 번호 '+C1+' 보충 → 등록 취소 불가');
    /* 이미 v0.8.9가 대조만 하고 번호 없이 둔 기록(o=? · rv 9)도 다시 보충 */
    const T2=cl(S);T2.adm[id].f={i:z.i,rule:z.rule,exp:z.exp,act:z.act,amt:z.amt,fee:z.fee,day:z.day,note:z.note,o:'?',rv:9};led(T2);ok(T2.adm[id].f.aid===C1&&T2.adm[id].f.rv===RV.ADM_RV,'R8-03 v0.8.9가 대조만 한 기록(o=? · rv 9)도 번호 보충');}
  /* R8-04: 가상 과거 ADM(무번호)을 현재 번호로 정정한 뒤 보존 ADM 목록에서 수금 → 정정 취소. 발행 당시 번호는 무번호(빈칸) → 등록 취소 가능 */
  {const S=cl(S0);RV.authSync(D,S);let done=false,n=0;const PS='PR-SEED-TEST';
    for(const b of D._fb.values()){if(done||n>=12)break;if(b.liable!=='ADM'||b.rule!=='fare'||D.au[b.i]||RV.held(D,S,b.i)||D.it[b.i]!==0)continue;const st=RV.admState(D,S,b).st;if(!RV.ADMFRZ[st]||st==='done'||st==='withdrawn')continue;n++;
      const T=cl(S);RV.authSync(D,T);reg(T,Object.keys(T.auth.rec)[0],PS,{ty:'PR',cls:RV.CLS[D.ci[b.i]].c,conts:null,rt:null,ag:null,agt:RV.AG[D.ag[b.i]].t,fb:'P',pct:100,max:0,emb:0,from:D.T-2000,to:D.T+2000},D.T-8);
      const C=cl(T);RV.authSync(D,C);RV.admSet(D,C,RV.admAll(D,C).find(q=>q.id===b.id),'done');        // 대조군: 정정 전에 수금
      const fid=fix(T,{i:b.i,kind:'au',to:PS});if(!fid)continue;const g=RV.admAll(D,T).find(q=>q.id===b.id);if(!g||!RV.audit(D).some(q=>q.id===b.id))continue;const ga=g.aid;RV.admSet(D,T,g,'done');const u=T.adm[b.id].f;RV.fixRevoke(D,T,fid,'u1','시험');RV.authSync(D,T);
      const Lc=led(cl(C)),L=led(cl(T));RV.authSync(D,T);
      ok(ga===''&&u.aid===''&&u.o==='i'&&sum(u)===sum(b)&&same(L,Lc)&&!RV.authBusy(D,T,PS)&&RV.authUnreg(D,cl(T),PS)===true,'R8-04 가상 과거 ADM '+b.id+'('+W(sum(b))+'원, 무번호): 정정 뒤 수금해도 발행 당시 번호는 빈칸 · 대조군과 장부 같음 · 정정 취소 후 '+PS+' 등록 취소 가능');
      /* v0.8.9가 현재 번호로 적어 둔 기록(o=i · rv 9)은 최초 판정의 번호로 바로잡음 */
      const T2=cl(T);Object.assign(T2.adm[b.id].f,{aid:PS,rv:9});led(T2);ok(T2.adm[b.id].f.aid===''&&sum(T2.adm[b.id].f)===sum(b),'R8-04 v0.8.9가 현재 번호로 적은 가상 과거분 기록 → 빈칸(무번호)으로 바로잡음 · 금액 그대로');done=true;}
    if(!done)ok(true,'R8-04 해당 사례 없음(기준일 자료)');}
  /* R8-01: 같은 예약 두 장(앞 장이 한도 1장을 씀, 뒤 장은 한도 초과) → 같은 날 두 장을 100% 번호로 묶음 정정 → 앞 장만 다른 번호로 개별 정정 → 뒤 장 운임 미달 ADM 발행.
     「개별 정정만 적용」은 신청 규칙상 불가능(묶음 처리 중에는 개별 신청 불가) → 제외 → 107,800원 · 100% 번호로 복원 */
  if(f0){const i=f0.i,keys=Object.keys(D).filter(k=>D[k]&&D[k].length===D.n&&typeof D[k]!=='string'),sub=['sg','ff','qq','tt'].filter(k=>Array.isArray(D[k])),saved=[];let j=i+1;while(j<D.n&&(D.pnr[j]===D.pnr[i]||D._fb.has(j+'-fare')||D._fb.has(j+'-auth')))j++;
    const put=(arr,k)=>{saved.push([arr,k,arr[k]]);arr[k]=arr[i];};for(const k of keys)put(D[k],j);for(const k of sub)for(const a of D[k])put(a,j);D._aud=null;D._av=null;D._asig=null;
    try{const S=prep();RV.audit(D);const on=[];for(let t=0;t<D.n;t++)if(RV.auOf(D,t)===kb)on.push(t);on.sort((a,b)=>D.iss[a]-D.iss[b]||a-b);const rk=on.indexOf(j);        // 한도 = 뒤 장 앞에 있는 항공권 수 → 앞 장이 빠지면 뒤 장이 한도 안
      rev(S,nb,{max:rk},D.T-7);RV.audit(D);const lim=on.indexOf(i)>=0&&on.indexOf(i)<rk&&D._av[j]===2&&RV.audit(D).some(q=>q.id===j+'-auth');
      const x=fix(S,{i,kind:'au',to:C1,grp:1}),xr=x&&S.fix.req[x].more&&S.fix.req[x].more.includes(j),y=fix(S,{i,kind:'au',to:C3}),g=RV.audit(D).find(q=>q.id===j+'-fare');
      if(!lim||!xr||!y||!g)ok(true,'R8-01 재현 준비 불가(기준일 자료)');else{const v1=sum(g);RV.admSet(D,S,g,'issued');const Lc=led(cl(S)),T=cl(S);delete T.adm[g.id].f;const L=led(T),u=T.adm[g.id].f;
        ok(u.rb&&!u.unk&&sum(u)===v1&&u.aid===C1&&!u.aids&&same(L,Lc),'R8-01 묶음 정정 뒤 개별 정정 — 「개별만 적용」 순서 제외 → '+W(v1)+'원 · '+C1+' 복원 · 1230 · 4400 차이 0');}}
    finally{for(let k=saved.length-1;k>=0;k--){const [a,x,v]=saved[k];a[x]=v;}D._aud=null;D._av=null;D._asig=null;}}
  RV.authSync(D,RV.newState());}
/* v0.8.11 — GPT 9차 검수 반영: 신청 시점 번호로 증명되는 순서(그날 취소한 묶음과 그 뒤 신청한 개별 정정) · 출처 표시 없는 가상 과거분 후속 처리 기록의 번호 */
{const AI=RV.AI,fa=[{id:'t1',nm:'영업 확인서.jpg',type:'image/jpeg',size:1200}],W=v=>Math.round(v).toLocaleString(),cl=S=>JSON.parse(JSON.stringify(S));
  const led=S=>{RV.ccSync(S,D.M0);RV.authSync(D,S);RV.admNorm(D,S);const L=RV.build(D,S);RV.admLedger(D,S,L);return L;};
  const rev=(S,id,o,aday)=>{const row=RV.authRowOf(S.auth.rec[id]),X={};RV.AUTHF.AKEY.forEach((k,j)=>X[k]=String(row[j]));for(const k in o)X[k]=String(o[k]);X.rev=id;X.att=fa;const c=RV.authSubmit(D,S,X,'u9','조건 변경');RV.authDecide(D,S,c.rid,'u3',1);if(aday!=null)S.auth.req[c.rid].aday=aday;RV.authSync(D,S);};
  const fix=(S,o,aday)=>{const x=RV.fixSubmit(D,S,Object.assign({why:'정정',att:fa},o),'u2');if(x.err)return null;RV.fixDecide(D,S,x.fid,'u1',1);if(aday!=null)S.fix.req[x.fid].aday=aday;RV.authSync(D,S);return x.fid;};
  const reg=(S,from,nid,x,day)=>{const c=Object.assign({},S.auth.rec[from],{id:nid},x);delete c.crid;delete c.ver;RV.authRegFile(D,S,[c],'u9');S.auth.rec[nid].reg=day;RV.authSync(D,S);};
  const same=(a,b)=>a.bal[AI[1230]]===b.bal[AI[1230]]&&a.bal[AI[4400]]===b.bal[AI[4400]],sum=f=>f.amt+f.fee;
  const S0=RV.newState();RV.authSync(D,S0);{const X=RV.authExport(D),P=RV.authParse(X.text,D,S0);RV.authRegFile(D,S0,P.rows,'u9');for(const k in S0.auth.rec)if(S0.auth.rec[k].src==='file')S0.auth.rec[k].reg=D.T-9;}RV.authSync(D,S0);
  const nb=Object.keys(S0.auth.rec).find(k=>/^GV-\d{4}-101$/.test(k)),C1='GV-TEST-COPY',C3='GV-TEST-OTHER';
  const prep=()=>{const S=cl(S0);RV.authSync(D,S);rev(S,nb,{pct:98},D.T-8);reg(S,nb,C1,{pct:100,max:0},D.T-8);reg(S,nb,C3,{pct:98,max:0},D.T-8);return S;};
  const Sp=nb?prep():null,kb=nb?D.AUTH.findIndex(A=>A&&A.id===nb):-1,f0=nb?RV.audit(D).find(q=>q.liable==='ADM'&&q.rule==='fare'&&RV.auOf(D,q.i)===kb&&!D._fb.has(q.id)&&!RV.held(D,Sp,q.i)):null;
  /* R9-01: 같은 예약 두 장 복제. 원래 번호 A · 묶음 대상 B 모두 「뒤 장 앞의 항공권 수」만큼 한도 → 묶음 정정(B) → 묶음 취소 → 앞 장만 C로 개별 정정(신청 시점 번호 A) → 뒤 장 운임 미달 102,600원(A) 발행
     「묶음 유효 + 개별 적용」(뒤 장이 B 한도 안 → 107,800원)은 개별 정정의 신청 시점 번호가 A이므로 불가능 → 제외 → 102,600원 · A 복원 */
  if(f0){const i=f0.i,keys=Object.keys(D).filter(k=>D[k]&&D[k].length===D.n&&typeof D[k]!=='string'),sub=['sg','ff','qq','tt'].filter(k=>Array.isArray(D[k])),saved=[];let j=i+1;while(j<D.n&&(D.pnr[j]===D.pnr[i]||D._fb.has(j+'-fare')||D._fb.has(j+'-auth')))j++;
    const put=(arr,k)=>{saved.push([arr,k,arr[k]]);arr[k]=arr[i];};for(const k of keys)put(D[k],j);for(const k of sub)for(const a of D[k])put(a,j);D._aud=null;D._av=null;D._asig=null;
    const rankOn=(k,t)=>{const on=[];for(let q=0;q<D.n;q++)if(RV.auOf(D,q)===k)on.push(q);on.sort((a,b)=>D.iss[a]-D.iss[b]||a-b);return on.indexOf(t);};
    try{const run=rev1=>{const S=prep();RV.audit(D);rev(S,nb,{max:rankOn(kb,j)},D.T-7);const x=fix(S,{i,kind:'au',to:C1,grp:1});if(!x||!(S.fix.req[x].more||[]).includes(j))return null;
        const k1=D.AUTH.findIndex(A=>A&&A.id===C1);rev(S,C1,{max:rankOn(k1,j)},D.T-7);RV.audit(D);if(RV.audit(D).some(q=>q.id===j+'-fare'))return null;        // 묶음만: 뒤 장은 B 한도 초과(운임 미달 없음)
        let y;if(rev1){y=fix(S,{i,kind:'au',to:C3});RV.fixRevoke(D,S,x,'u1','시험');}else{RV.fixRevoke(D,S,x,'u1','시험');RV.authSync(D,S);y=fix(S,{i,kind:'au',to:C3});}        // 화면과 같이 취소 뒤 재계산하고 신청RV.authSync(D,S);
        const g=RV.audit(D).find(q=>q.id===j+'-fare');if(!y||!g)return null;RV.admSet(D,S,g,'issued');return {S,g,y:S.fix.req[y]};};
      const A1=run(false);if(!A1)ok(true,'R9-01 재현 준비 불가(기준일 자료)');else{const v=sum(A1.g),Lc=led(cl(A1.S)),T=cl(A1.S);delete T.adm[A1.g.id].f;const L=led(T),u=T.adm[A1.g.id].f;
        ok(A1.y.from===nb&&u.rb&&!u.unk&&sum(u)===v&&u.aid===nb&&!u.aids&&same(L,Lc),'R9-01 묶음 취소 뒤 신청한 개별 정정(신청 시점 번호 '+nb+') — 「묶음 유효 + 개별」 제외 → '+W(v)+'원 · '+nb+' 복원 · 1230 · 4400 차이 0');
        /* 반대 순서: 묶음이 살아 있을 때 개별 정정을 신청 · 결재(신청 시점 번호 B) → 그 뒤 묶음 취소. 「묶음 유효 + 개별」(107,800원)도 실제로 있었을 수 있음 → 금액 확인 필요 */
        const A2=run(true);if(A2){const T2=cl(A2.S);delete T2.adm[A2.g.id].f;led(T2);const u2=T2.adm[A2.g.id].f;ok(A2.y.from===C1&&u2.unk&&u2.amt===0&&(u2.aids||[u2.aid]).includes(nb),'R9-01 반대 순서(개별 정정의 신청 시점 번호 '+C1+') → 두 상태 모두 가능 → 금액 확인 필요 · 번호 후보 유지');}else ok(true,'R9-01 반대 순서 재현 불가');}}
    finally{for(let k=saved.length-1;k>=0;k--){const [a,x,v]=saved[k];a[x]=v;}D._aud=null;D._av=null;D._asig=null;}}
  /* R9-02: v0.8.4 ~ v0.8.7이 무번호 가상 과거 ADM의 후속 처리(수금)에서 현재 번호를 적은 기록(출처 표시 없음) → 금액 그대로, 번호는 빈칸으로 바로잡음 */
  {const S=cl(S0);RV.authSync(D,S);let done=false,n=0;const PS='PR-SEED-TEST';
    for(const b of D._fb.values()){if(done||n>=12)break;if(b.liable!=='ADM'||b.rule!=='fare'||D.au[b.i]||RV.held(D,S,b.i)||D.it[b.i]!==0)continue;const st=RV.admState(D,S,b).st;if(!RV.ADMFRZ[st]||st==='done'||st==='withdrawn')continue;n++;
      const T=cl(S);RV.authSync(D,T);reg(T,Object.keys(T.auth.rec)[0],PS,{ty:'PR',cls:RV.CLS[D.ci[b.i]].c,conts:null,rt:null,ag:null,agt:RV.AG[D.ag[b.i]].t,fb:'P',pct:100,max:0,emb:0,from:D.T-2000,to:D.T+2000},D.T-8);
      const fid=fix(T,{i:b.i,kind:'au',to:PS});if(!fid)continue;T.adm[b.id]={st:'done',day:b.day,cday:D.T,f:{i:b.i,rule:b.rule,exp:b.exp,act:b.act,amt:b.amt,fee:b.fee,day:b.day,note:b.note,aid:PS}};RV.fixRevoke(D,T,fid,'u1','시험');RV.authSync(D,T);
      const Lc=led(cl(T));led(T);const u=T.adm[b.id].f;RV.authSync(D,T);
      ok(u.aid===''&&sum(u)===sum(b)&&!RV.authBusy(D,T,PS)&&RV.authUnreg(D,cl(T),PS)===true,'R9-02 v0.8.4 ~ v0.8.7 형식(출처 표시 없음) 가상 과거 ADM '+b.id+' 후속 처리 기록: '+W(sum(b))+'원 유지 · 번호 '+PS+' → 빈칸 · 등록 취소 가능');
      const T2=cl(T);Object.assign(T2.adm[b.id].f,{aid:PS,o:'?',rv:10});led(T2);ok(T2.adm[b.id].f.aid==='','R9-02 v0.8.10이 대조만 한 같은 기록(o=? · rv 10)도 빈칸으로 바로잡음');done=true;}
    if(!done)ok(true,'R9-02 해당 사례 없음(기준일 자료)');}
  RV.authSync(D,RV.newState());}
/* v0.8.12 — GPT 10차 검수 반영: 신청 시점 번호를 설명할 수 있는 중간 정정만 고려 · 옛 판(문자열 순서)이 만든 신청 시점 번호는 근거로 쓰지 않음 */
{const AI=RV.AI,fa=[{id:'t1',nm:'영업 확인서.jpg',type:'image/jpeg',size:1200}],W=v=>Math.round(v).toLocaleString(),cl=S=>JSON.parse(JSON.stringify(S));
  const led=S=>{RV.ccSync(S,D.M0);RV.authSync(D,S);RV.admNorm(D,S);const L=RV.build(D,S);RV.admLedger(D,S,L);return L;};
  const rev=(S,id,o,aday)=>{const row=RV.authRowOf(S.auth.rec[id]),X={};RV.AUTHF.AKEY.forEach((k,j)=>X[k]=String(row[j]));for(const k in o)X[k]=String(o[k]);X.rev=id;X.att=fa;const c=RV.authSubmit(D,S,X,'u9','조건 변경');RV.authDecide(D,S,c.rid,'u3',1);if(aday!=null)S.auth.req[c.rid].aday=aday;RV.authSync(D,S);};
  /* 정정: 신청일 · 결재일을 정할 수 있게(신청일 = 결재일 기본) */
  const fix=(S,o,day)=>{const x=RV.fixSubmit(D,S,Object.assign({why:'정정',att:fa},o),'u2');if(x.err)return null;RV.fixDecide(D,S,x.fid,'u1',1);if(day!=null){S.fix.req[x.fid].aday=day;S.fix.req[x.fid].day=day;}RV.authSync(D,S);return x.fid;};
  const can=(S,fid,day)=>{RV.fixRevoke(D,S,fid,'u1','시험');if(day!=null)S.fix.req[fid].cday=day;RV.authSync(D,S);};
  const reg=(S,from,nid,x,day)=>{const c=Object.assign({},S.auth.rec[from],{id:nid},x);delete c.crid;delete c.ver;RV.authRegFile(D,S,[c],'u9');S.auth.rec[nid].reg=day;RV.authSync(D,S);};
  const same=(a,b)=>a.bal[AI[1230]]===b.bal[AI[1230]]&&a.bal[AI[4400]]===b.bal[AI[4400]],sum=f=>f.amt+f.fee;
  const S0=RV.newState();RV.authSync(D,S0);{const X=RV.authExport(D),P=RV.authParse(X.text,D,S0);RV.authRegFile(D,S0,P.rows,'u9');for(const k in S0.auth.rec)if(S0.auth.rec[k].src==='file')S0.auth.rec[k].reg=D.T-9;}RV.authSync(D,S0);
  const nb=Object.keys(S0.auth.rec).find(k=>/^GV-\d{4}-101$/.test(k)),C1='GV-TEST-COPY',C3='GV-TEST-OTHER',T=D.T;
  const prep=()=>{const S=cl(S0);RV.authSync(D,S);rev(S,nb,{pct:98},T-8);reg(S,nb,C1,{pct:100,max:0},T-8);reg(S,nb,C3,{pct:98,max:0},T-8);return S;};
  const Sp=nb?prep():null,kb=nb?D.AUTH.findIndex(A=>A&&A.id===nb):-1,f0=nb?RV.audit(D).find(q=>q.liable==='ADM'&&q.rule==='fare'&&RV.auOf(D,q.i)===kb&&!D._fb.has(q.id)&&!RV.held(D,Sp,q.i)):null;
  if(!f0)ok(true,'R10 해당 적발 없음(기준일 자료)');else{const i=f0.i,keys=Object.keys(D).filter(k=>D[k]&&D[k].length===D.n&&typeof D[k]!=='string'),sub=['sg','ff','qq','tt'].filter(k=>Array.isArray(D[k])),saved=[];let j=i+1;while(j<D.n&&(D.pnr[j]===D.pnr[i]||D._fb.has(j+'-fare')||D._fb.has(j+'-auth')))j++;
    const put=(arr,k,v)=>{saved.push([arr,k,arr[k]]);arr[k]=v===undefined?arr[i]:v;};for(const k of keys)put(D[k],j);for(const k of sub)for(const a of D[k])put(a,j);D._aud=null;D._av=null;D._asig=null;
    const rankOn=(k,t)=>{const on=[];for(let q=0;q<D.n;q++)if(RV.auOf(D,q)===k)on.push(q);on.sort((a,b)=>D.iss[a]-D.iss[b]||a-b);return on.indexOf(t);};
    /* 공통: A · B 한도를 「뒤 장 앞의 항공권 수」로 → 뒤 장은 앞 장이 있으면 한도 초과 */
    const limits=(S,bundle)=>{rev(S,nb,{max:rankOn(kb,j)},T-7);const k1=D.AUTH.findIndex(A=>A&&A.id===C1);if(bundle){RV.audit(D);rev(S,C1,{max:rankOn(k1,j)},T-7);}};
    const judge=(S,g)=>{RV.admSet(D,S,g,'issued');const Lc=led(cl(S)),To=cl(S);delete To.adm[g.id].f;const L=led(To);return {u:To.adm[g.id].f,same:same(L,Lc)};};
    try{
      /* R10-01 (가): 12/4 묶음(B) · 앞 장 A로 중간 정정 → 그날 취소, 12/5 묶음 취소 · 앞 장 C 정정(신청 시점 번호 A) → 중간 정정은 신청 전에 취소돼 설명 불가 → 102,600원 · A 복원 */
      {const S=prep();RV.audit(D);rev(S,nb,{max:rankOn(kb,j)},T-7);const x=fix(S,{i,kind:'au',to:C1,grp:1},T-1);const k1=D.AUTH.findIndex(A=>A&&A.id===C1);RV.audit(D);rev(S,C1,{max:rankOn(k1,j)},T-7);
        const z=fix(S,{i,kind:'au',to:nb},T-1);if(z)can(S,z,T-1);can(S,x,T);const y=fix(S,{i,kind:'au',to:C3});const g=RV.audit(D).find(q=>q.id===j+'-fare');
        if(!x||!z||!y||!g||S.fix.req[y].from!==nb)ok(true,'R10-01 (가) 재현 준비 불가');else{const v=sum(g),r=judge(S,g);ok(r.u.rb&&!r.u.unk&&sum(r.u)===v&&r.u.aid===nb&&r.same,'R10-01 (가) 전날 결재 · 취소한 중간 정정은 신청 시점 번호를 설명 못 함 → '+W(v)+'원 · '+nb+' 복원 · 1230 · 4400 차이 0');
          /* 규칙 버전 11(v0.8.11)이 금액 확인 필요로 이관한 같은 기록 → 한 번 다시 판정해 복원 */
          {const T2=cl(S);T2.adm[g.id].f={i:g.i,rule:'fare',exp:0,act:0,amt:0,fee:0,day:T2.adm[g.id].day||T,note:'',aid:'',unk:1,o:'m',rv:11,aids:[nb,C1]};const L=led(T2),u=T2.adm[g.id].f;ok(u.rb&&!u.unk&&sum(u)===v&&u.aid===nb&&u.rv===RV.ADM_RV,'R10-01 (가) 규칙 버전 11이 금액 확인 필요로 이관한 기록 → 다시 판정 → '+W(v)+'원 · '+nb+' 복원');}
          /* 신청 시점 번호가 없는 옛 요청 → 근거 없음 → 금액 확인 필요 */
          {const T3=cl(S);delete T3.fix.req[y].from;delete T3.adm[g.id].f;led(T3);const u=T3.adm[g.id].f;ok(u.unk&&u.amt===0&&(u.aids||[]).includes(C1),'R10-01 (가) 신청 시점 번호가 없는 옛 요청 → 두 상태 모두 후보 → 금액 확인 필요');}}}
      /* R10-01 (나): 모두 같은 날 — 묶음(B) · 앞 장 C로 중간 정정 · 취소 · 묶음 취소 · 앞 장 C 정정(신청 시점 번호 A). 중간 정정은 신청 시점 번호를 설명하지 못해 「묶음 · 뒤 정정 동시」는 제외되지만,
         발행이 「묶음 유효 · 중간 정정 유효」 순간이었을 수 있음(같은 날이라 가를 수 없음) → 그 상태의 금액도 후보 → 자동 확정하지 않음 */
      {const S=prep();RV.audit(D);rev(S,nb,{max:rankOn(kb,j)},T-7);const x=fix(S,{i,kind:'au',to:C1,grp:1});const k1=D.AUTH.findIndex(A=>A&&A.id===C1);RV.audit(D);rev(S,C1,{max:rankOn(k1,j)},T-7);
        const z=fix(S,{i,kind:'au',to:C3});if(z)can(S,z);can(S,x);const y=fix(S,{i,kind:'au',to:C3});const g=RV.audit(D).find(q=>q.id===j+'-fare');
        if(!x||!z||!y||!g||S.fix.req[y].from!==nb)ok(true,'R10-01 (나) 재현 준비 불가');else{const v=sum(g),r=judge(S,g);ok(r.u.unk&&r.u.amt===0&&(r.u.aids||[]).includes(C1)&&(r.u.aids||[]).includes(nb),'R10-01 (나) 같은 날 중간 정정('+C3+')이 유효하던 순간의 발행도 가능 → 그 금액도 후보 → 금액 확인 필요 · 후보 '+nb+' · '+C1);}}
      /* R10-01 (다): 같은 날 중간 정정의 번호가 A(묶음이 살아 있어도 앞 장이 A일 수 있음) → 「묶음 유효 + 개별」(107,800원)도 가능 → 금액 확인 필요 */
      {const S=prep();RV.audit(D);rev(S,nb,{max:rankOn(kb,j)},T-7);const x=fix(S,{i,kind:'au',to:C1,grp:1});const k1=D.AUTH.findIndex(A=>A&&A.id===C1);RV.audit(D);rev(S,C1,{max:rankOn(k1,j)},T-7);
        const z=fix(S,{i,kind:'au',to:nb});const y=fix(S,{i,kind:'au',to:C3});if(z)can(S,z);can(S,x);const g=RV.audit(D).find(q=>q.id===j+'-fare');
        if(!x||!z||!y||!g||S.fix.req[y].from!==nb)ok(true,'R10-01 (다) 재현 준비 불가');else{const r=judge(S,g);ok(r.u.unk&&r.u.amt===0&&(r.u.aids||[r.u.aid]).includes(C1),'R10-01 (다) 같은 날 중간 정정이 '+nb+'(신청 시점 번호를 설명함) → 두 상태 모두 가능 → 금액 확인 필요 · 후보에 '+C1);}}
      /* R10-02: 옛 판 순서 — 앞 장 원래 번호를 다른 번호로 두고 999(앞 장 → A) · 1000(두 장 묶음 → B) · 1001(앞 장 → C). 옛 판(문자열 순서)에서는 1001의 신청 시점 번호가 A
         → 999 · 1000의 문자열 순서와 숫자 순서가 달라 신청 시점 번호를 근거로 쓰지 않음 → 102,600원으로 자동 확정하지 않음(금액 확인 필요, 후보에 B) */
      {const S=prep(),as=D.AUTH.findIndex(A=>A&&A.id!==nb&&!A.pend&&A.id!==C1&&A.id!==C3&&D.AUTH.indexOf(A)>=1);put(D.au,i,as);D._aud=null;D._av=null;D._asig=null;RV.authSync(D,S);S.fix.seq=998;
        const w=fix(S,{i,kind:'au',to:nb});limits(S,false);const x=fix(S,{i,kind:'au',to:C1,grp:1});const k1=D.AUTH.findIndex(A=>A&&A.id===C1);RV.audit(D);rev(S,C1,{max:rankOn(k1,j)},T-7);
        const y=fix(S,{i,kind:'au',to:C3});if(y)S.fix.req[y].from=nb;        // v0.8.2가 문자열 순서로 남겼을 신청 시점 번호
        const g=RV.audit(D).find(q=>q.id===j+'-fare');
        if(!w||!x||!y||!g||!/-999$/.test(w)||!/-1000$/.test(x)||!(S.fix.req[x].more||[]).includes(j))ok(true,'R10-02 재현 준비 불가 '+[!!w,!!x,!!y,!!g]);else{const v=sum(g);RV.admSet(D,S,g,'issued');can(S,x);const To=cl(S);delete To.adm[g.id].f;led(To);const u=To.adm[g.id].f;
          ok(!(u.rb&&sum(u)!==v)&&(u.unk||sum(u)===v)&&(u.aids||[u.aid]).includes(C1),'R10-02 옛 판 순서(999 → 1000 → 1001)의 신청 시점 번호는 근거로 쓰지 않음 → '+W(v)+'원 발행 건을 다른 금액으로 확정하지 않음('+(u.unk?'금액 확인 필요':W(sum(u))+'원')+') · 후보에 '+C1);}}
      /* v0.9.0 순서 키: 같은 처리를 순서 키와 함께 기록하면 같은 날이어도 발행 시점의 상태를 바로 가림 */
      put(D.au,i,D.au[j]);D._aud=null;D._av=null;D._asig=null;        // R10-02가 바꾼 앞 장 원래 번호를 반환
      RV.stamp=STAMP;try{
        /* O1: (나)와 같은 처리 — 발행이 모든 처리 뒤 → 102,600원 · A 확정(금액 확인 필요 아님) */
        {const S=prep();RV.audit(D);rev(S,nb,{max:rankOn(kb,j)},T-7);const x=fix(S,{i,kind:'au',to:C1,grp:1});const k1=D.AUTH.findIndex(A=>A&&A.id===C1);RV.audit(D);rev(S,C1,{max:rankOn(k1,j)},T-7);
          const z=fix(S,{i,kind:'au',to:C3});if(z)can(S,z);can(S,x);const y=fix(S,{i,kind:'au',to:C3});const g=RV.audit(D).find(q=>q.id===j+'-fare');
          if(!x||!z||!y||!g)ok(true,'v0.9.0 O1 재현 준비 불가');else{const v=sum(g);RV.admSet(D,S,g,'issued');const io=S.adm[g.id].iord,To=cl(S);delete To.adm[g.id].f;led(To);const u=To.adm[g.id].f;
            ok(io>S.fix.req[y].aord&&u.rb&&!u.unk&&sum(u)===v&&u.aid===nb,'v0.9.0 같은 날 처리 · 발행 순서 키(발행 '+io+' > 개별 정정 결재 '+S.fix.req[y].aord+') → 발행 시점 상태 확정 → '+W(v)+'원 · '+nb);}}
        /* O2: 같은 처리에서 발행이 「묶음 · 중간 정정 유효」 순간 → 그때의 금액(B 번호)으로 확정 */
        {const S=prep();RV.audit(D);rev(S,nb,{max:rankOn(kb,j)},T-7);const x=fix(S,{i,kind:'au',to:C1,grp:1});const k1=D.AUTH.findIndex(A=>A&&A.id===C1);RV.audit(D);rev(S,C1,{max:rankOn(k1,j)},T-7);
          const z=fix(S,{i,kind:'au',to:C3});const g=RV.audit(D).find(q=>q.id===j+'-fare');let ok2=false,msg='v0.9.0 O2 재현 준비 불가';
          if(x&&z&&g&&RV.auOf(D,j)===k1){const v=sum(g);RV.admSet(D,S,g,'issued');can(S,z);can(S,x);const y=fix(S,{i,kind:'au',to:C3});const To=cl(S);delete To.adm[g.id].f;led(To);const u=To.adm[g.id].f;
            ok2=!!y&&u.rb&&!u.unk&&sum(u)===v&&u.aid===C1;msg='v0.9.0 발행이 묶음 · 중간 정정 유효 순간(순서 키) → '+W(v)+'원 · '+C1+' 확정(실제 '+(u.unk?'금액 확인 필요':W(sum(u))+'원 · '+u.aid)+')';ok(ok2,msg);}else ok(true,msg);}
        /* O3: 이전 버전에서 발행한 기록(순서 키 없음) 뒤에 v0.9.0에서 같은 날 정정 결재 → 그 정정은 발행 뒤로 확정(이전에는 같은 날이라 금액 확인 필요) */
        {const run=on=>{RV.stamp=()=>({});const S=prep();RV.audit(D);rev(S,nb,{max:rankOn(kb,j)},T-7);const x=fix(S,{i,kind:'au',to:C1,grp:1},T-1);const k1=D.AUTH.findIndex(A=>A&&A.id===C1);RV.audit(D);rev(S,C1,{max:rankOn(k1,j)},T-7);
            const z=fix(S,{i,kind:'au',to:nb},T-1);if(z)can(S,z,T-1);can(S,x,T);const y=fix(S,{i,kind:'au',to:C3});const g=RV.audit(D).find(q=>q.id===j+'-fare');if(!x||!z||!y||!g)return null;
            const v=sum(g);RV.admSet(D,S,g,'issued');if(on)RV.stamp=STAMP;const w=fix(S,{i:j,kind:'au',to:C1});RV.stamp=STAMP;if(!w)return null;const To=cl(S);delete To.adm[g.id].f;led(To);return {v,u:To.adm[g.id].f,w:S.fix.req[w]};};
          const a=run(true),b=run(false);if(!a||!b)ok(true,'v0.9.0 O3 재현 준비 불가');else{ok(a.w.aord&&a.u.rb&&!a.u.unk&&sum(a.u)===a.v&&a.u.aid===nb,'v0.9.0 이전 버전 발행 기록 · 그 뒤 같은 날 v0.9.0 정정(순서 키 '+a.w.aord+') → 발행 뒤로 판단 → '+W(a.v)+'원 · '+nb+' 유지');
            ok(b.u.unk,'v0.9.0 같은 정정에 순서 키가 없으면(이전 버전 방식) 같은 날이라 금액 확인 필요 — 순서 키의 효과 확인');}}
      }finally{RV.stamp=()=>({});}
      /* v0.9.1 — GPT 11차 R11-01: 이전 버전(문자열 순서) 999(앞 장 → A) · 1000(두 장 묶음 → B)만으로 발행한 기록. 문자열 순서에서는 1000 → 999로 적용되어 앞 장 A · 뒤 장 B(한도 안) → 107,800원 발행 가능 */
      {const as=D.AUTH.findIndex(A=>A&&A.id!==nb&&!A.pend&&A.id!==C1&&A.id!==C3&&D.AUTH.indexOf(A)>=1);
        const mk=day=>{const S=prep();put(D.au,i,as);D._aud=null;D._av=null;D._asig=null;RV.authSync(D,S);S.fix.seq=998;const w=fix(S,{i,kind:'au',to:nb},day);RV.audit(D);rev(S,nb,{max:rankOn(kb,j)},T-7);
          const x=fix(S,{i,kind:'au',to:C1,grp:1},day);const k1=D.AUTH.findIndex(A=>A&&A.id===C1);RV.audit(D);rev(S,C1,{max:rankOn(k1,j)},T-7);
          if(!w||!x||!/-999$/.test(w)||!/-1000$/.test(x)||!(S.fix.req[x].more||[]).includes(j))return null;
          const S2=cl(S);RV.authSync(D,S2);const y=fix(S2,{i,kind:'au',to:nb});const g=y&&RV.audit(D).find(q=>q.id===j+'-fare'&&RV.auOf(D,j)===k1);const v=g?sum(g):0;RV.authSync(D,S);        // 문자열 순서의 상태 = 묶음 뒤 앞 장만 A
          if(!g)return null;S.adm[g.id]={st:'issued',day:T};return {S,g,v};};        // v0.8.2 형식: 고정 금액 없음
        const P=mk(T-1),Q=mk(null);
        if(!P||!Q)ok(true,'R11-01 재현 준비 불가');else{
          {const To=cl(P.S);led(To);const u=To.adm[P.g.id].f;ok(u.rb&&!u.unk&&sum(u)===P.v&&u.aid===C1,'R11-01 전날 999 · 1000 결재 → 발행: 문자열 순서(이전 버전)의 '+W(P.v)+'원 · '+C1+' 복원(숫자 순서에서는 뒤 장 한도 초과로 운임 적발 없음)');}
          {const To=cl(Q.S);led(To);const u=To.adm[Q.g.id].f;ok(!(u.rb&&sum(u)!==Q.v)&&(u.unk||sum(u)===Q.v)&&(u.aids||[u.aid]).includes(C1),'R11-01 같은 날 999 · 1000 결재 → 발행: 다른 금액으로 확정하지 않음('+(u.unk?'금액 확인 필요':W(sum(u))+'원')+') · 후보에 '+C1);}
          {const To=cl(P.S);To.adm[P.g.id].f={i:P.g.i,rule:'fare',exp:0,act:0,amt:0,fee:0,day:P.g.day,note:'',aid:'',unk:1,o:'m',rv:12};led(To);const u=To.adm[P.g.id].f;ok(u.rb&&!u.unk&&sum(u)===P.v&&u.rv===RV.ADM_RV,'R11-01 규칙 버전 12가 이관한 기록도 다시 판정 → '+W(P.v)+'원 복원');}}}
      /* v0.9.1 — GPT 11차 R11-02: 신청일 미상(0) — R10-01 (가)에서 개별 정정의 신청일만 0. 중간 정정(A)이 신청 시점에 유효했을 수 있어 「묶음 + 개별 정정」도 가능 → 금액 확인 필요 */
      {put(D.au,i,D.au[j]);D._aud=null;D._av=null;D._asig=null;const S=prep();RV.audit(D);rev(S,nb,{max:rankOn(kb,j)},T-7);const x=fix(S,{i,kind:'au',to:C1,grp:1},T-1);const k1=D.AUTH.findIndex(A=>A&&A.id===C1);RV.audit(D);rev(S,C1,{max:rankOn(k1,j)},T-7);
        const z=fix(S,{i,kind:'au',to:nb},T-1);if(z)can(S,z,T-1);can(S,x,T);const y=fix(S,{i,kind:'au',to:C3});const g=RV.audit(D).find(q=>q.id===j+'-fare');
        if(!x||!z||!y||!g||S.fix.req[y].from!==nb)ok(true,'R11-02 재현 준비 불가');else{const v=sum(g);S.fix.req[y].day=0;const r=judge(S,g);
          ok(r.u.unk&&r.u.amt===0&&(r.u.aids||[]).includes(C1)&&(r.u.aids||[]).includes(nb),'R11-02 신청일 미상 → 중간 정정('+nb+')이 신청 시점 번호를 설명할 수 있음 → '+W(v)+'원으로 확정하지 않음(금액 확인 필요 · 후보 '+nb+' · '+C1+')');}}}
    finally{for(let k=saved.length-1;k>=0;k--){const [a,x,v]=saved[k];a[x]=v;}D._aud=null;D._av=null;D._asig=null;}}
  RV.authSync(D,RV.newState());}
/* v0.9.0 — 금액 확정 입력 · 처리 순서 키 */
{RV.stamp=STAMP;try{const AI=RV.AI,W=v=>Math.round(v).toLocaleString(),fa=[{id:'t1',nm:'발행 문서.pdf',type:'application/pdf',size:1200}],T=D.T;
  const led=S=>{RV.ccSync(S,D.M0);RV.authSync(D,S);RV.admNorm(D,S);const L=RV.build(D,S);RV.admLedger(D,S,L);return L;};
  const row=(L,d,a)=>{const r=L.ma.get(RV.ymOf(d));return r?r[AI[a]]:0;};
  /* 순서 키: 처리마다 1씩 증가 · 시각 기록 */
  {const S=RV.newState();RV.authSync(D,S);const fs=RV.audit(D).filter(f=>f.liable==='ADM'&&!RV.held(D,S,f.i)&&RV.admState(D,S,f).st==='new').slice(0,2);RV.admSet(D,S,fs[0],'issued');RV.admSet(D,S,fs[1],'issued');const a=S.adm[fs[0].id],b=S.adm[fs[1].id];
    ok(a.ord>0&&b.ord===a.ord+1&&a.iord===a.ord&&a.f.ord===a.ord&&/T\d\d:\d\d/.test(a.ts)&&S.clk===b.ord,'v0.9.0 처리 순서 키 — 발행 '+a.ord+' → '+b.ord+' · 발행 순서 키(iord) · 시각 기록');
    RV.admSet(D,S,fs[0],'done');ok(S.adm[fs[0].id].iord===a.ord&&S.adm[fs[0].id].ord===b.ord+1,'v0.9.0 수금 처리 뒤에도 발행 순서 키 유지');}
  /* 금액 확정: 금액 확인 필요(0원) 기록 → 확정 금액을 확정일 전표로 */
  const S=RV.newState();RV.authSync(D,S);const pool=RV.audit(D).filter(f=>f.liable==='ADM'&&f.rule==='fare'&&!RV.held(D,S,f.i)&&RV.admState(D,S,f).st==='new');const g1=pool[0],g2=pool[1],g3=pool[2];
  const d0=T-75,d1=T-45,regs=D.AUTH.filter((a,k)=>k>=1&&a&&!a.pend).map(a=>a.id);
  S.adm[g1.id]={st:'issued',day:d0,f:{i:g1.i,rule:'fare',exp:0,act:0,amt:0,fee:0,day:g1.day,note:'',aid:'',aids:regs.slice(0,2),unk:1,o:'m',rv:RV.ADM_RV}};
  S.adm[g2.id]={st:'done',day:d0,cday:d1,f:Object.assign(RV.admSnap(D,g2),{o:'?',rv:RV.ADM_RV,chk:{amt:1,fee:0}})};
  S.adm[g3.id]={st:'issued',day:d0,f:Object.assign(RV.admSnap(D,g3),{o:'i',rv:RV.ADM_RV})};
  const L0=led(JSON.parse(JSON.stringify(S))),bal0=L0.bal[AI[1230]];
  const bad=RV.admConfirm(D,S,g1.id,{amt:'',fee:0,aid:'',doc:'',why:'',att:[]},'u1');ok(bad.err&&['amt','doc','why','att'].every(k=>bad.err.includes(k)),'v0.9.0 금액 확정 — 금액 · 문서 번호 · 사유 · 증빙 누락 거절');
  ok((RV.admConfirm(D,S,g1.id,{amt:1000,fee:0,aid:'GV-NONE-999',doc:'D1',why:'대조',att:fa},'u1').err||[]).includes('aid'),'v0.9.0 금액 확정 — 등록되지 않은 번호 거절');
  ok((RV.admConfirm(D,S,g3.id,{amt:1000,fee:0,aid:'',doc:'D1',why:'대조',att:fa},'u1').err||[]).includes('src'),'v0.9.0 금액 확정 — 발행 시 고정한 기록(o=i)은 대상 아님');
  const v1=98000,f1=2000,r1=RV.admConfirm(D,S,g1.id,{amt:v1,fee:f1,aid:regs[1],doc:'ADM-2611-0042',why:'발행 문서 대조',att:fa},'u1');const u1=S.adm[g1.id].f;
  ok(r1.ok&&u1.o==='c'&&!u1.unk&&u1.amt===v1&&u1.fee===f1&&u1.aid===regs[1]&&!u1.aids&&u1.cf.amt0===0&&u1.cf.was==='unk'&&u1.cf.day===T&&u1.cf.ord>0,'v0.9.0 금액 확인 필요 → '+W(v1+f1)+'원 · '+regs[1]+' 확정(o=c · 확정 전 금액 0원 보존)');
  ok((RV.admConfirm(D,S,g1.id,{amt:1,fee:0,aid:'',doc:'D',why:'w',att:fa},'u1').err||[]).includes('done'),'v0.9.0 확정한 기록은 다시 확정하지 않음');
  const v2=g2.amt+g2.fee+5000,r2=RV.admConfirm(D,S,g2.id,{amt:g2.amt+5000,fee:g2.fee,aid:'',doc:'ADM-2610-0007',why:'발행 문서 대조',att:fa},'u1');
  const L1=led(JSON.parse(JSON.stringify(S))),dm=(L,d,a)=>row(L,d,a)-row(L0,d,a);
  ok(r1.ok&&dm(L1,d0,1230)===0&&dm(L1,d0,4400)===0&&dm(L1,T,1230)===v1+f1,'v0.9.0 확정 차액 '+W(v1+f1)+'원은 확정일 월 전표 — 발행 월('+RV.dstr(d0).slice(0,7)+') 금액은 그대로');
  ok(r2.ok&&dm(L1,d0,1230)===0&&dm(L1,d1,1100)===0&&dm(L1,T,1100)===5000&&dm(L1,T,4400)===-(v1+f1)-5000&&Math.abs(L1.bal[AI[1230]]-bal0-(v1+f1))<1,'v0.9.0 수금 완료 건(발행 문서 대조 필요)의 확정 차액 5,000원 — 확정일에 수입 · 현금 차액 전표, 미수금 잔액 변동 없음');
  const vr=RV.verify(D,S,L1);ok(vr.every(x=>x.ok),'v0.9.0 확정 후 장부 검증 통과');
  /* 확정 기록은 이관 점검이 건드리지 않음(규칙 버전이 올라가도) */
  {const T2=JSON.parse(JSON.stringify(S));T2.adm[g1.id].f.rv=1;led(T2);const z=T2.adm[g1.id].f;ok(z.o==='c'&&z.amt===v1&&z.aid===regs[1]&&z.rv===1,'v0.9.0 확정 기록은 이관 점검 대상 아님(규칙 버전과 무관)');}
  ok(RV.authBusy(D,S,regs[1]),'v0.9.0 확정한 발행 번호('+regs[1]+')는 등록 취소 불가');
  /* 확정 후에는 금액 확인 필요 제한이 풀려 수금 처리 가능 */
  {const f=RV.admAll(D,S).find(x=>x.id===g1.id);const e=RV.admSet(D,S,f,'done');ok(!e&&S.adm[g1.id].st==='done'&&S.adm[g1.id].f.amt===v1,'v0.9.0 확정 후 수금 처리 가능(확정 금액 유지)');}
}finally{RV.stamp=()=>({});}}
/* v0.9.2 — GPT 12차 검수 반영(금액 확정 부서 귀속 · 금액 형식 · 결재권 · 등록 번호 · 대기 복귀 순서 키 · 처리일) */
{RV.stamp=STAMP;try{const AI=RV.AI,W=v=>Math.round(v).toLocaleString(),fa=[{id:'t1',nm:'발행 문서.pdf',type:'application/pdf',size:1200}],T=D.T;
  const led=S=>{RV.ccSync(S,D.M0);RV.authSync(D,S);RV.admNorm(D,S);const L=RV.build(D,S);RV.admLedger(D,S,L);return L;},cl=x=>JSON.parse(JSON.stringify(x));
  const S=RV.newState();RV.authSync(D,S);const pool=RV.audit(D).filter(f=>f.liable==='ADM'&&f.rule==='fare'&&!RV.held(D,S,f.i)&&RV.admState(D,S,f).st==='new');
  const d0=T-75,d1=T-45,d2=T-40,[g1,g2,g3,g4]=pool;
  const mk=(g,o)=>Object.assign({day:d0,f:Object.assign(RV.admSnap(D,g),{o:'?',rv:RV.ADM_RV,chk:{amt:1,fee:0}})},o);
  S.adm[g1.id]=mk(g1,{st:'issued'});S.adm[g2.id]=mk(g2,{st:'done',cday:d1});S.adm[g3.id]=mk(g3,{st:'withdrawn',cday:d1,wday:d2,rfd:1});S.adm[g4.id]=mk(g4,{st:'withdrawn',wday:d2});
  const ms=[...new Set([d0,d1,d2,T].map(RV.ymOf))],tieOk=(S,L)=>ms.every(m=>{const r=RV.ccRep(D,S,L,m),t=r.tie.find(x=>x.k==='adm'),p=RV.ccPL(D,S,L,m);return t&&Math.abs(t.a-t.b)<1&&Math.abs(p.com[AI[4400]])<1;});
  const admOf=(S,L,m)=>RV.ccRep(D,S,L,m).tot.adm;
  const S0=cl(S),L0=led(S0);ok(tieOk(S0,L0),'v0.9.2 확정 전 — 부서별 ADM 수입 = 장부 4400(E4) · 4400 공통 0(E5)');
  for(const [g,dv] of [[g1,5000],[g2,5000],[g3,3000],[g4,-2000]]){const r=RV.admConfirm(D,S,g.id,{amt:String(g.amt+dv),fee:String(g.fee),aid:'',doc:'ADM-'+g.i,why:'발행 문서 대조',att:fa},'u1');if(!r.ok)console.log('cf err',g.id,JSON.stringify(r));}
  const L1=led(cl(S)),S1=cl(S);RV.admNorm(D,S1);
  const dm=m=>admOf(S1,L1,m)-admOf(S0,L0,m);
  ok(tieOk(S1,L1)&&dm(RV.ymOf(d0))===0&&dm(RV.ymOf(d1))===0&&dm(RV.ymOf(d2))===0&&dm(RV.ymOf(T))===5000+5000,'R12-01 확정 차액의 부서 귀속 — 발행 · 수금 · 환급 · 철회 월은 그대로, 확정일 월에만 '+W(10000)+'원(미수 · 수금 완료 건) · 철회 건은 순액 0 · E4 · E5 공통 0');
  /* R12-02 금액 형식 */
  {const T2=cl(S0),id=g1.id,c=x=>RV.admConfirm(D,T2,id,Object.assign({fee:'0',aid:'',doc:'D',why:'w',att:fa},x),'u1');
    const bad=[' , ',',','1,23','12,3456','1.5','-1','','9007199254740993','1000000000000'].map(a=>[a,(c({amt:a}).err||[])]);
    ok(bad.every(([a,e])=>e.includes('amt')||e.includes('big'))&&!T2.adm[id].f.cf&&(T2.clk||0)===(S0.clk||0),'R12-02 쉼표만 · 잘못된 쉼표 · 소수 · 음수 · 빈 값 · 범위 초과 거절(상태 · 순서 키 그대로)');
    const r=c({amt:'0'});ok(r.ok&&T2.adm[id].f.amt===0&&T2.adm[id].f.cf,'R12-02 숫자 0은 0원 확정');
    const T3=cl(S0),r3=RV.admConfirm(D,T3,id,{amt:'1,234,567',fee:'000',aid:'',doc:'D',why:'w',att:fa},'u1');ok(r3.ok&&T3.adm[id].f.amt===1234567&&T3.adm[id].f.fee===0,'R12-02 세 자리 쉼표 1,234,567 허용');}
  /* R12-03 결재권 */
  {const T2=cl(S0),id=g1.id,x={amt:'1',fee:'0',aid:'',doc:'D',why:'w',att:fa},k0=T2.clk||0;const a=RV.admConfirm(D,T2,id,x,'u2'),b=RV.admConfirm(D,T2,id,x,''),c2=RV.admConfirm(D,T2,id,x,'u10');
    const T3=cl(S0);T3.cfg.us.u1={st:'lock'};const d=RV.admConfirm(D,T3,id,x,'u1');
    ok([a,b,c2,d].every(r=>(r.err||[]).includes('who'))&&!T2.adm[id].f.cf&&(T2.clk||0)===k0,'R12-03 심사 담당 · 확정자 없음 · 영업 팀장 · 잠금 사용자 → 엔진에서 거절(기록 · 순서 키 그대로)');
    const T4=cl(S0);T4.cfg.add.push({id:'u90',nm:'시험',dept:'수입관리팀',title:'팀장',role:'팀장',st:'on'});ok(RV.admConfirm(D,T4,id,x,'u90').ok,'R12-03 추가한 수입관리 팀장 계정은 확정 가능(화면과 같은 기준)');}
  /* R12-04 미등록 번호 */
  {const pend=D.AUTH.find((a,k)=>k>=1&&a&&a.pend);if(!pend)ok(true,'R12-04 미등록 번호 없음(기준일 자료)');else{const T2=cl(S0),r=RV.admConfirm(D,T2,g1.id,{amt:'1',fee:'0',aid:pend.id,doc:'D',why:'w',att:fa},'u1');ok((r.err||[]).includes('aid')&&!T2.adm[g1.id].f.cf,'R12-04 미등록 번호('+pend.id+')는 발행 당시 번호로 확정 불가');}}
  /* R12-05 대기 복귀 · R12-06 처리일 */
  {const T2=RV.newState();RV.authSync(D,T2);const f=pool[5];RV.admSet(D,T2,f,'hold');const k=T2.clk;RV.admSet(D,T2,f,'new');const u=T2.adm[f.id];
    ok(u&&u.st==='new'&&u.ord===k+1&&u.ts&&u.pday===T&&RV.admState(D,T2,f).st==='new','R12-05 「재검토」(대기 복귀)도 처리 순서 키 · 시각 기록');
    const T3=cl(S0);RV.admSet(D,T3,RV.admAll(D,T3).find(x=>x.id===g1.id),'done');const z=T3.adm[g1.id];ok(z.st==='done'&&z.day===d0&&z.cday===T&&z.pday===T&&z.ts,'R12-06 수금 처리 — 발행일('+RV.dstr(d0)+')과 별도로 처리일('+RV.dstr(T)+') 기록');}
}finally{RV.stamp=()=>({});}}
/* v0.10.2 — GPT 13차 R13-01: 처리일(pday)이 없는 v0.9.0 ~ v0.9.1 기록의 처리일 */
{const T=D.T,ts='2026-12-05T09:30:00.000Z',S=RV.newState();RV.authSync(D,S);const f=RV.audit(D).find(x=>x.liable==='ADM'&&!RV.held(D,S,x.i));const d0=T-64;
  const v091={done:{st:'done',day:d0,cday:T,ord:3,ts},wd:{st:'withdrawn',day:d0,wday:T,ord:4,ts},rf:{st:'withdrawn',day:d0,cday:T-30,wday:T,rfd:1,ord:5,ts},is:{st:'issued',day:T,ord:1,iord:1,ts},dp:{st:'disputed',day:d0,ord:2,ts},nw:{st:'new',ord:6,ts,pday:T}};
  ok(RV.admPday(v091.done)===T&&RV.admPday(v091.wd)===T&&RV.admPday(v091.rf)===T&&RV.admPday(v091.is)===T&&RV.admPday(v091.dp)===null&&RV.admPday(v091.nw)===T,'R13-01 처리일 — 수금 완료 = 수금일 · 철회 · 환급 = 철회일 · 발행 = 그날 · 처리일을 알 수 없는 소명 접수 = 표시 안 함 · pday 우선');
  /* 장부 · 상태 · 순서 키 불변: v0.9.1 형식 수금 완료 기록을 읽어도 그대로 */
  const S1=JSON.parse(JSON.stringify(S));S1.adm[f.id]=Object.assign({f:Object.assign(RV.admSnap(D,f),{o:'i',rv:RV.ADM_RV,ord:1,ts})},v091.done);const s0=JSON.stringify(S1.adm[f.id]);
  RV.ccSync(S1,D.M0);RV.authSync(D,S1);RV.admNorm(D,S1);const L=RV.build(D,S1);RV.admLedger(D,S1,L);ok(JSON.stringify(S1.adm[f.id])===s0&&RV.verify(D,S1,L).every(x=>x.ok),'R13-01 v0.9.1 형식 기록(처리일 없음)을 읽어도 상태 · 금액 · 순서 키 불변 · 장부 검증 통과');}
/* v0.11.2 — GPT 16차 R16-01: 이미 상신 · 결재 · 승인된 판매 보고는 옛 양식의 임시 저장 · 상신 · 다른 단계 처리로 되돌리지 않음 */
{const S=RV.newState();RV.authSync(D,S);let L=RV.build(D,S);const o=RV.dsrOpen(D,L).find(x=>x.st==='none'&&x.cashL>0);
  if(o){const rp={cash:o.cashL,dep:o.cashL,depDay:o.due,why:'',memo:''},B=[{k:'bank',nm:'b.pdf',id:'fB'}],A_=[{k:'bank',nm:'a.pdf',id:'fA'}];
    ok(RV.dsrAct(D,S,L,o.key,'submit',{rep:rp,att:B,u:'w'+o.ag,hm:'09:00'})===true,'R16-01 상신 처리');L=RV.build(D,S);const s0=JSON.stringify(S.dsr[o.key]);
    const r1=RV.dsrAct(D,S,L,o.key,'save',{rep:Object.assign({},rp,{memo:'A'}),att:A_}),r2=RV.dsrAct(D,S,L,o.key,'submit',{rep:rp,att:A_,u:'w'+o.ag,hm:'09:05'}),r3=RV.dsrAct(D,S,L,o.key,'ok',{u:'u2',hm:'09:10'});
    L=RV.build(D,S);ok(r1===false&&r2===false&&r3===false&&JSON.stringify(S.dsr[o.key])===s0&&L.dsr(o.ag,o.day).st==='sub'&&L.dsr(o.ag,o.day).att[0].id==='fB','R16-01 상신된 보고에 임시 저장 · 재상신 · 승인 거부 — 상태 · 증빙 그대로');
    RV.dsrAct(D,S,L,o.key,'approve',{u:'m'+o.ag,hm:'09:30'});L=RV.build(D,S);ok(L.dsr(o.ag,o.day).st==='rcv'&&RV.dsrAct(D,S,L,o.key,'reject',{u:'m'+o.ag,hm:'09:40',m:'x'})===false,'R16-01 결재 뒤 부서장 반려 거부');}
  else ok(false,'R16-01 시험 대상 보고 없음');}
/* v0.13.1(27차) R27-01 · R27-03: 공통 기준 자료 함수(빌드 · 화면 공용)와 빌드의 UTF-8 지정 */
{require('../src/engine_master.js');const fs=require('fs'),path=require('path'),b=fs.readFileSync(path.join(__dirname,'..','build.py'),'utf8');
  const j=JSON.parse(RV.masterOf('t')),k=JSON.parse(RV.masterOf('t',{source:'browser',asOf:'2026-12-05',month:'2026-12'}));
  ok(/subprocess\.run\([^\n]*encoding='utf-8'/.test(b),'R27-03 build.py가 Node 출력을 UTF-8로 읽음');
  ok(j.source==='build'&&k.source==='browser'&&k.as_of==='2026-12-05'&&j.routes.length===12&&j.departments.length===RV.CC.length&&j.field_notes&&j.field_notes['routes.days'].includes('0 = 일요일'),'R27-01 공통 기준 자료 출처 표시 · 필드 설명');
  ok(j.partner_segments.filter(x=>x.codeshare).every(x=>x.operating_carrier&&x.operating_flights.length===x.flights.length),'R27 의견 공동운항 실제 운항사');
  {const su={};j.sales_units.forEach(x=>su[x.code]=x);const fn=j.field_notes;   /* v0.13.2(28차) R28-01: 빈 값 설명이 실제 레코드와 맞음 */
   const st=j.sales_units.every(x=>(x.station!=null)===(RV.AG.find(a=>a.id===x.code).man===1)),cu=j.sales_units.every(x=>(x.currency!=null)===(x.station!=null));
   ok(su.HQT.station==='HQ'&&su.WEB.station===null&&su.WEB.settlement===null&&st&&cu&&fn['sales_units.station'].includes('본사 발권 HQ')&&fn['sales_units.station'].includes('홈페이지')&&fn['sales_units.settlement'].includes('거래마다')&&!/null[^.]*본사 발권/.test(fn['sales_units.station']),'R28-01 station · currency · settlement 빈 값 설명');}}

/* v0.14.0 — ① 대결 · 전결 · 복수 계좌 · 기준 정보 편집 · 승인 번호 결재선 */
{const S=RV.newState();RV.authSync(D,S);let L=RV.build(D,S);const T=D.T;
  /* 복수 계좌: 은행 입금 = 계좌별 합 · 가상 보고는 계좌별 금액을 갖고 일치 */
  const NRT=RV.AG.findIndex(a=>a.id==='BR-NRT'),PVG=RV.AG.findIndex(a=>a.id==='BR-PVG');
  ok(RV.dsrAccts(NRT).length===2&&RV.dsrAccts(PVG)[1].usd===1&&RV.dsrAccts(RV.AG.findIndex(a=>a.id==='HQT')).length===1,'v0.14 수납 계좌 — 도쿄 보조 계좌 · 상하이 USD 계좌 · 본사 1개');
  {let nb=0,bad=0,okd=0;for(const ag of [NRT,PVG])for(let d=T-21;d<T;d++){const o=L.dsr(ag,d);if(!o.bank)continue;nb++;const b=o.bank;if(b.lines.length!==2||b.lines[0].amt+b.lines[1].amt!==b.amt)bad++;
      if(ag===PVG&&!(b.lines[1].rate>0&&(b.lines[1].usd>0||b.lines[1].amt===0)))bad++;if(o.st==='ok'&&o.rep.deps&&RV.dsrCheck(o).every(x=>x.ok||x.info))okd++;}
    ok(nb>0&&!bad&&okd>0,'v0.14 복수 계좌 입금 내역 '+nb+'건 — 계좌별 합 = 입금액, USD 계좌 환전 표시, 계좌별 보고 일치 '+okd+'건');}
  /* 계좌별 금액이 다르면 불일치(합계는 같아도) */
  {const o=RV.dsrOpen(D,L).find(x=>x.ag===NRT&&x.st==='none'&&x.cashL>0&&x.bank);if(o){const sp=o.bank.lines.map(l=>l.amt),rp={cash:o.cashL,dep:o.cashL,depDay:o.bank.day,why:'',memo:'',deps:[sp[0]+100,sp[1]-100]};
      const t=Object.assign({},o,{rep:rp,att:[{k:'bank'}]});ok(RV.dsrHard(t).some(x=>x.k==='bank'&&x.txt==='계좌별 입금액 불일치')&&!RV.dsrHard(Object.assign({},t,{rep:Object.assign({},rp,{deps:sp})})).length,'v0.14 계좌별 입금액 불일치 판정');}
    else ok(true,'v0.14 계좌별 시험 대상 없음(건너뜀)');}
  /* 대결: 다른 부서장만 · 기간 안에서만 · 결재 단계에 원 결재자 기록 */
  {const o=RV.dsrOpen(D,L).find(x=>x.st==='none'&&x.cashL>0&&RV.dsrAccts(x.ag).length===1);const ag=o.ag,oth=RV.AGS.BRL.find(a=>a!==ag);
    ok(RV.dsrDlSet(D,S,ag,{to:'w'+oth,from:T,until:T+3},'m'+ag).err==='to'&&RV.dsrDlSet(D,S,ag,{to:'m'+ag,from:T,until:T+3},'m'+ag).err==='to'&&RV.dsrDlSet(D,S,ag,{to:'m'+oth,from:T-1,until:T+3},'m'+ag).err==='day','v0.14 대결자 제한(판매 담당 · 본인 · 지난 날짜 거부)');
    ok(RV.dsrDlSet(D,S,ag,{to:'m'+oth,from:T,until:T+3},'m'+ag).ok,'v0.14 대결 등록');
    RV.dsrAct(D,S,L,o.key,'submit',{rep:{cash:o.cashL,dep:o.cashL,depDay:o.due,why:'',memo:''},att:[{k:'bank',nm:'a.pdf'}],u:'w'+ag,hm:'09:00'});L=RV.build(D,S);
    const third=RV.AGS.BRL.find(a=>a!==ag&&a!==oth);ok(RV.dsrAct(D,S,L,o.key,'approve',{u:'m'+third,hm:'09:10'})===false,'v0.14 대결자가 아닌 다른 부서장 결재 거부');
    ok(RV.dsrAct(D,S,L,o.key,'approve',{u:'m'+oth,hm:'09:20'})===true,'v0.14 대결자 결재');L=RV.build(D,S);const st=L.dsr(ag,o.day).steps.find(x=>x.a==='approve');ok(st.u==='m'+oth&&st.dl==='m'+ag&&L.dsr(ag,o.day).st==='rcv','v0.14 결재 단계에 대결 표시(원 결재자 '+st.dl+')');
    RV.dsrDlEnd(D,S,ag,'m'+ag);ok(RV.dsrDlOf(D,S,ag)===null,'v0.14 대결 종료');}
  /* 전결: 켜면 기준 이하 · 대조 일치는 rcv 직행, 기준 초과는 sub */
  {S.cfg.dsrDg={on:1,lim:3000000};const l=RV.dsrOpen(D,L).filter(x=>['none','draft','ret'].includes(x.st)&&x.cashL>0&&x.bank&&x.bank.amt===x.cashL&&RV.dsrAccts(x.ag).length===1);const sm=l.find(x=>Math.abs(x.cashK)<=3000000),bg=l.find(x=>Math.abs(x.cashK)>3000000);
    const go=o=>{RV.dsrAct(D,S,L,o.key,'submit',{rep:{cash:o.cashL,dep:o.cashL,depDay:o.bank.day,why:'',memo:''},att:[{k:'bank',nm:'a.pdf'}],u:'w'+o.ag,hm:'09:00'});L=RV.build(D,S);return L.dsr(o.ag,o.day);};
    if(sm){const r=go(sm);ok(r.st==='rcv'&&r.steps.some(x=>x.a==='dg'),'v0.14 전결 — 기준 이하 · 대조 일치 → 부서장 결재 생략');}else ok(true,'v0.14 전결 소액 대상 없음');
    if(bg){const r=go(bg);ok(r.st==='sub'&&!r.steps.some(x=>x.a==='dg'),'v0.14 전결 — 기준 초과는 부서장 결재');}else ok(true,'v0.14 전결 고액 대상 없음');
    const md=l.find(x=>x!==sm&&x!==bg&&Math.abs(x.cashK)<=3000000);if(md){RV.dsrAct(D,S,L,md.key,'submit',{rep:{cash:md.cashL,dep:md.cashL-1,depDay:md.bank.day,why:'x',memo:''},att:[{k:'bank',nm:'a.pdf'}],u:'w'+md.ag,hm:'09:00'});L=RV.build(D,S);ok(L.dsr(md.ag,md.day).st==='sub','v0.14 전결 — 대조 불일치면 부서장 결재');}
    S.cfg.dsrDg={on:0,lim:3000000};}
  L=RV.build(D,S);RV.admLedger(D,S,L);ok(RV.verify(D,S,L).every(x=>x.ok),'v0.14 DSR 처리 뒤 장부 검증');
  /* 기준 정보 편집 */
  {const old=RV.ROUTES[0].base,ag=RV.AG.findIndex(a=>a.t==='B'),cm0=RV.AG[ag].cm;
    ok(RV.mstReq(D,S,{k:'fare',key:0,val:old+10000,from:T,why:'x'},'u9').err.includes('from'),'v0.14 기준 운임 — 적용일은 내일부터');
    ok(RV.mstReq(D,S,{k:'fare',key:0,val:old+10000,from:T+5,why:'x'},'u3').err.includes('perm'),'v0.14 기준 운임 — 운임 처리 권한 없는 사용자 기안 거부');
    const r=RV.mstReq(D,S,{k:'fare',key:0,val:old+10000,from:T+5,why:'성수기 조정'},'u9');ok(r.id&&RV.mstReq(D,S,{k:'fare',key:0,val:old+20000,from:T+6,why:'x'},'u9').err.includes('dup'),'v0.14 기준 운임 기안 · 중복 결재 대기 거부');
    ok(RV.mstDecide(D,S,r.id,'u1',true).err==='ROLE'&&RV.mstDecide(D,S,r.id,'u9',true).err==='SELF','v0.14 결재권(영업 팀장) · 본인 결재 거부');
    const L0=JSON.stringify([...L.bal]);RV.mstDecide(D,S,r.id,'u10',true);L=RV.build(D,S);RV.admLedger(D,S,L);
    ok(RV.mstAt(S,'fare',0,T+4)===old&&RV.mstAt(S,'fare',0,T+5)===old+10000&&RV.mstNow(D,S,'fare',0).next.from===T+5&&JSON.stringify([...L.bal])===L0,'v0.14 적용일부터 새 운임 · 그 전은 기존 · 장부 불변');
    const c=RV.mstReq(D,S,{k:'comm',key:ag,val:cm0+1,from:T+1,why:'계약 갱신'},'u3');ok(c.id&&RV.mstDecide(D,S,c.id,'u10',true).err==='ROLE'&&RV.mstDecide(D,S,c.id,'u1',true).ok&&RV.mstAt(S,'comm',ag,T+1)===cm0+1,'v0.14 수수료율 — 정산 담당 기안 · 수입관리 팀장 결재');
    ok(RV.mstCancel(D,S,c.id,'u1','').err==='WHY'&&RV.mstCancel(D,S,c.id,'u1','계약 보류').ok&&RV.mstAt(S,'comm',ag,T+1)===cm0,'v0.14 적용 전 취소(사유 필수) → 기존 요율');}
  /* 승인 번호 결재선 */
  {const base={ty:'PR',nm:'시험',cls:'Y',conts:'',rt:'',ag:'',agt:'',from:RV.dstr(T),to:RV.dstr(T+30),fb:'P',pct:'80',max:'',emb:'',cc:'',dept:'',by:'',day:'',memo:''};
    const a=RV.authSubmit(D,S,Object.assign({},base),'u9','x'),b=RV.authSubmit(D,S,Object.assign({},base,{pct:'40'}),'u9','x'),c2=RV.authSubmit(D,S,Object.assign({},base),'u9','x',{over:1});
    ok(a.line===1&&b.line===2&&c2.line===2,'v0.14 결재선 — 할인 20% 1단계 · 할인 60% 2단계 · 한도 초과 2단계');
    ok(RV.authDecide(D,S,b.rid,'u11',true).err==='ROLE','v0.14 2단계 — 본부장이 1단계 결재 거부');
    ok(RV.authDecide(D,S,b.rid,'u10',true).step===1&&!S.auth.rec[b.id]&&RV.authReqs(D,S).find(x=>x.rid===b.rid).st==='sub','v0.14 2단계 — 영업 팀장 결재 뒤에도 결재 대기(등록 전)');
    ok(RV.authDecide(D,S,b.rid,'u10',true).err==='ROLE'&&RV.authDecide(D,S,b.rid,'u11',true).id===b.id&&S.auth.rec[b.id]&&RV.authReqs(D,S).find(x=>x.rid===b.rid).a1.u==='u10','v0.14 2단계 — 본부장 결재로 등록 · 1단계 결재 기록 유지');
    ok(RV.authDecide(D,S,a.rid,'u10',true).id===a.id,'v0.14 1단계 결재선은 영업 팀장 결재로 등록');}
}
/* 30차 검수 반영(v0.15.0) — R30-01 ~ R30-05 판별 */
{const S=RV.newState();RV.ccSync(S,D.M0,D.T);RV.authSync(D,S);let L=RV.build(D,S);const T=D.T,A=RV.AI,GV=RV.EI.GV;
  /* R30-01: 상품권 결제 항공권의 건별 전표(상세)가 상품권 선수금을 쓰고, 집계와 같은 금액 */
  {let n=0,bad=0,sum=0;for(let i=0;i<D.n;i++){if(D.ent[i]!==GV||RV.held(D,S,i))continue;n++;const v=RV.docView(D,S,i);if(v.posts.some(p=>p.acc===A[1200]))bad++;for(const p of v.posts)if(p.acc===A[2500])sum+=p.amt;}
    ok(n>0&&!bad&&Math.abs(sum-D._base.gvU)<1,'R30-01 상품권 결제 '+n+'건 — 상세 전표에 매출채권 없음, 상세의 상품권 선수금 합계 = 집계');}
  /* R30-02: 상품권 판매액은 원래 값으로 검사(부호 · 소수 · 문자열 거절) */
  {const S2=JSON.parse(JSON.stringify(S)),e=v=>RV.gvSell(D,S2,{buyer:'가',amt:v},'u4').err;ok(e(-100000)==='amt'&&e(99999.6)==='amt'&&e(100000.4)==='amt'&&e('100000')==='amt'&&e(NaN)==='amt'&&!e(100000)&&Object.keys(S2.ops.gv).length===1,'R30-02 판매액 −100,000 · 99,999.6 · 100,000.4 · 문자열 거절, 100,000 등록');}
  /* R30-03: 통화 단위 올림이 정확한 경계에서 한 단위 더 올라가지 않음 — 모든 통화 · 월에서 경계 · 직전 · 직후 */
  {let bad=0,cnt=0;for(let c=1;c<RV.CUR.length;c++)for(let m=D.M0-14;m<=D.M0+12;m++){const fx=RV.fxOf(c,m),f100=Math.round(fx*100),u=RV.CURU[c];
      for(const n of [800,1234,57]){const b=n*u*f100/100;if(!Number.isInteger(b))continue;cnt++;const r=RV.fareAmtX(b,c,m),r1=RV.fareAmtX(b-1,c,m),r2=RV.fareAmtX(b+1,c,m);if(r!==b||r1!==b||r2!==Math.round((n+1)*u*f100/100))bad++;}}
    const k=asof!=='2026-12-05'?-1:(()=>{for(let i=0;i<D.n;i++)if(RV.pnrCode(D.pnr[i])==='K8NCT7'&&D.px[i]===1)return i;return -1;})();      // 예약번호는 기준일마다 달라지므로 30차 재현 사례는 2026-12-05에서만
    ok(cnt>100&&!bad&&(k<0||(D.ff[0][k]===234853&&D.ff[1][k]===79547)),'R30-03 외화 올림 경계 '+cnt+'건 일치'+(k>=0?' · K8NCT7-1 첫 방향 234,853원 · 79,547원':''));}
  /* R30-04: 교환 발권 행 — 원 번호만 적은 행 · RelatedTicketNumber에만 원 번호를 적은 행도 같은 거래로 연결 */
  {let done=0;for(const P of RV.bspPers(D,'BSPKR',6)){const x=RV.bspExport(D,'BSPKR',P.key),ls=x.text.split('\r\n'),hi=ls.findIndex(l=>l.startsWith('AgentCode')),j=ls.findIndex((l,q)=>q>hi&&/,EXCH,/.test(l));if(j<0)continue;
      const R0=RV.bspRecon(D,S,L,RV.bspParse(x.text)),f=ls[j].split(','),L1=f.length-1,tk=f[3],rel=f[L1],k0=R0.rows.find(r=>r.ty==='EXCH'&&r.tk===tk).k;
      const v1=ls.slice(),g1=f.slice();g1[3]=rel;g1[L1]='';v1[j]=g1.join(',');const R1=RV.bspRecon(D,S,L,RV.bspParse(v1.join('\r\n')));
      const v2=ls.slice(),g2=f.slice();g2[3]='';v2[j]=g2.join(',');const B2=RV.bspParse(v2.join('\r\n')),R2=RV.bspRecon(D,S,L,B2);
      const one=R=>R.rows.filter(r=>r.ty==='EXCH'&&(r.k==='bo'||r.k==='oo')).length===R0.rows.filter(r=>r.ty==='EXCH'&&(r.k==='bo'||r.k==='oo')).length&&R.rows.find(r=>r.ty==='EXCH'&&r.rel===rel&&!r.nt)&&R.rows.find(r=>r.ty==='EXCH'&&r.rel===rel).k===k0&&R.tie.ok;
      ok(one(R1)&&one(R2)&&!B2.meta.skip,'R30-04 교환 발권 '+tk+' — 원 번호만 · RelatedTicketNumber만 적은 행도 같은 거래(「'+k0+'」 그대로), 장부 대조 일치');done=1;break;}
    if(!done)ok(true,'R30-04 대상 회차 없음(건너뜀)');}
  /* R30-05: 대결 등록 · 종료는 그 부서의 부서장만, 결재 · 반려는 결재자 필수 */
  {const o=RV.dsrOpen(D,L).find(x=>x.st==='none'&&x.cashL>0&&RV.dsrAccts(x.ag).length===1);if(o){const ag=o.ag,oth=RV.AGS.BRL.find(a=>a!==ag);
      ok(RV.dsrDlSet(D,S,ag,{to:'m'+oth,from:T,until:T+3},'w'+ag).err==='by'&&RV.dsrDlSet(D,S,ag,{to:'m'+oth,from:T,until:T+3},'m'+oth).err==='by'&&!S.dl[ag],'R30-05 판매 담당 · 다른 부서장 명의의 대결 등록 거부');
      ok(RV.dsrDlSet(D,S,ag,{to:'m'+oth,from:T,until:T+3},'m'+ag).ok&&RV.dsrDlEnd(D,S,ag,'w'+ag).err==='by'&&RV.dsrDlOf(D,S,ag)==='m'+oth,'R30-05 부서장 등록 · 판매 담당의 종료 거부');
      RV.dsrAct(D,S,L,o.key,'submit',{rep:{cash:o.cashL,dep:o.cashL,depDay:o.due,why:'',memo:''},att:[{k:'bank',nm:'a.pdf'}],u:'w'+ag,hm:'09:00'});L=RV.build(D,S);
      ok(RV.dsrAct(D,S,L,o.key,'approve',{hm:'09:10'})===false&&RV.dsrAct(D,S,L,o.key,'reject',{u:'',hm:'09:10',m:'x'})===false&&L.dsr(ag,o.day).st==='sub','R30-05 결재자 없는 결재 · 반려 거부');
      ok(RV.dsrAct(D,S,L,o.key,'approve',{u:'m'+oth,hm:'09:20'})===true,'R30-05 유효한 대결자 결재');RV.dsrDlEnd(D,S,ag,'m'+ag);ok(RV.dsrDlOf(D,S,ag)===null,'R30-05 부서장 종료');}
    else ok(true,'R30-05 대상 없음(건너뜀)');}
}
/* 31차 검수 반영(v0.15.2) — R31-01: 교환 발권 행의 새 번호와 원 번호가 서로 다른 거래를 가리키면 번호 불일치 */
{const S=RV.newState();RV.ccSync(S,D.M0,D.T);RV.authSync(D,S);const L=RV.build(D,S);let done=0;
  for(const P of RV.bspPers(D,'BSPKR',6)){const x=RV.bspExport(D,'BSPKR',P.key),ls=x.text.split('\r\n'),hi=ls.findIndex(l=>l.startsWith('AgentCode'));
    const ex=ls.map((l,q)=>q>hi&&/,EXCH,/.test(l)?q:-1).filter(q=>q>=0);if(ex.length<2)continue;
    const a=ex[0],b=ex[1],ta=ls[a].split(',')[3],tb=ls[b].split(',')[3],v=ls.slice();v[a]=ls[a].replace(','+ta+',',','+tb+',');v[b]=ls[b].replace(','+tb+',',','+ta+',');
    const R0=RV.bspRecon(D,S,L,RV.bspParse(x.text)),R=RV.bspRecon(D,S,L,RV.bspParse(v.join('\r\n'))),rw=R.rows.filter(r=>r.ty==='EXCH'&&(r.tk===ta||r.tk===tb));
    ok(rw.length===2&&rw.every(r=>r.k==='amt'&&r.nt==='rel'&&r.rel!==r.xrel)&&R.tie.ok&&Math.abs(R.tie.d-R0.tie.d)<1&&R.sum.amt===R0.sum.amt+2,'R31-01 '+ta+' · '+tb+' 새 번호 맞바꿈 → 두 행 모두 번호 불일치(새 번호 · 원 번호가 다른 거래), 파일의 원 번호 표시, E3 그대로');
    const f=ls[a].split(','),L1=f.length-1,g=f.slice();g[L1]='';const v2=ls.slice();v2[a]=g.join(',');const R2=RV.bspRecon(D,S,L,RV.bspParse(v2.join('\r\n')));
    ok(R2.rows.find(r=>r.ty==='EXCH'&&r.tk===ta).k===R0.rows.find(r=>r.ty==='EXCH'&&r.tk===ta).k,'R31-01 원 번호가 비어 있는 행은 새 번호만으로 종전 판정 유지');done=1;break;}
  if(!done)ok(true,'R31-01 대상 회차 없음(건너뜀)');}
/* 32차 검수 반영(v0.16.1) — R32-01: 번호 불일치 교환 발권 행은 ADM 일괄 발행에서 제외 */
{const S=RV.newState();RV.ccSync(S,D.M0,D.T);RV.authSync(D,S);const L=RV.build(D,S);let done=0;
  for(const P of RV.bspPers(D,'BSPKR',6)){const x=RV.bspExport(D,'BSPKR',P.key),ls=x.text.split('\r\n'),hi=ls.findIndex(l=>l.startsWith('AgentCode'));
    const R0=RV.bspRecon(D,S,L,RV.bspParse(x.text)),P0=RV.bspAdmPlan(D,S,R0),g0=P0.go.find(g=>g.ty==='EXCH');if(!g0)continue;
    const ex=ls.map((l,q)=>q>hi&&/,EXCH,/.test(l)?q:-1).filter(q=>q>=0),a=ex.find(q=>ls[q].split(',')[3]===g0.tk),o=ex.find(q=>q!==a);if(a==null||o==null)continue;
    const f=ls[a].split(','),L1=f.length-1,fo=ls[o].split(','),v=ls.slice();f[L1]=fo[fo.length-1];v[a]=f.join(',');      // 새 번호 · 금액은 그대로, 원 번호만 다른 거래의 것으로
    const R=RV.bspRecon(D,S,L,RV.bspParse(v.join('\r\n'))),r=R.rows.find(q=>q.ty==='EXCH'&&q.tk===g0.tk),P1=RV.bspAdmPlan(D,S,R);
    ok(r&&r.k==='amt'&&r.nt==='rel'&&Math.abs(r.d-g0.d)<.01,'R32-01 원 번호 충돌 행 '+g0.tk+' = 번호 불일치(차이 '+g0.d+' 그대로)');
    ok(!P1.go.some(g=>g.tk===g0.tk)&&P1.skip.nt===1&&P1.n===P0.n-1&&Math.abs(P0.amt-P1.amt-g0.fs.reduce((s2,q)=>s2+q.amt,0))<1,'R32-01 일괄 발행 산정에서 제외('+P0.n+'건 → '+P1.n+'건, 번호 확인 1건)');
    const T2=JSON.parse(JSON.stringify(S)),u='u2',ri=RV.bspAdmIssue(D,T2,R,u);
    ok(ri.ok&&ri.n===P1.n&&g0.fs.every(q=>RV.admState(D,T2,q).st==='new'),'R32-01 실행해도 충돌 행의 적발은 대기 그대로(ADM 미발행)');
    const L2=RV.build(D,T2);RV.admLedger(D,T2,L2);const v2=RV.verify(D,T2,L2);ok(v2.every(q=>q.ok),'R32-01 발행 후 장부 검증 '+v2.length+'개 항목');done=1;break;}
  if(!done)ok(true,'R32-01 대상 회차 없음(건너뜀)');}
/* v0.18.0 — 정산 회차 입금 예정일의 영업일 보정: 회차 마감일 + 정해진 일수, 본사(한국) 은행 휴무일이면 다음 영업일. 지점 수납은 지점 나라의 영업일(v0.15.0) */
{const S=RV.newState();RV.ccSync(S,D.M0,D.T);RV.authSync(D,S);let L=RV.build(D,S);RV.admLedger(D,S,L);const ENT=RV.ENT,AG=RV.AG,T=D.T;
  const first=(cc,d)=>{while(!RV.holBiz(cc,d))d++;return d;};let bad=0,moved=0,n=0,cbad=0,posted=0;
  for(const b of L.batches){const E=ENT[b.e];if(E.id==='GV'||E.id==='ICH')continue;
    if(E.id==='CASH'){if(b.due!==first(AG[b.ag].pos||'KR',b.end+E.due))cbad++;continue;}
    n++;const raw=b.end+E.due;if(b.due!==first('KR',raw))bad++;if(b.due>raw)moved++;if(b.dep!=null&&b.st!=='late'&&!RV.holBiz('KR',b.due))posted++;}
  ok(n>100&&bad===0,'정산 회차 '+n+'개의 입금 예정일 = 마감일 + 일수 이후 첫 본사 영업일');ok(moved>0,'휴무일에 걸려 미뤄진 회차 '+moved+'개');ok(posted===0,'본사 휴무일에 입금 처리된 정산 회차 없음');ok(cbad===0,'지점 수납 입금 기한은 지점 나라의 다음 영업일 그대로');
  const v=RV.verify(D,S,L);ok(v.every(q=>q.ok),'영업일 보정 후 장부 검증 '+v.length+'개 항목');
  const w=L.batches.filter(b=>b.st==='wait'&&ENT[b.e].id!=='CASH'&&ENT[b.e].id!=='GV'&&b.due>T+1).sort((a,b)=>a.due-b.due)[0];
  if(w){const d0=w.due,ids=L.batches.filter(b=>b.st==='wait'&&ENT[b.e].id!=='CASH'&&b.due===d0).map(b=>b.id),bal0=L.bal.slice();
    ok(RV.holAct(D,S,{cc:'KR',day:d0,on:1,nm:'임시 공휴일',why:'영업일 보정 시험'},'u7').ok,'본사 임시 공휴일 등록 '+RV.dstr(d0));L=RV.build(D,S);RV.admLedger(D,S,L);
    const mv=L.batches.filter(b=>ids.includes(b.id));ok(mv.length===ids.length&&mv.every(b=>b.due===first('KR',d0+1)&&b.st==='wait'),'그날 입금 예정이던 정산 회차 '+ids.length+'개가 다음 영업일 '+RV.dstr(first('KR',d0+1))+'로');
    ok(L.bal.every((x,k)=>Math.abs(x-bal0[k])<1e-6),'대기 회차의 예정일만 바뀌고 장부 잔액은 그대로');
    ok(RV.holAct(D,S,{cc:'KR',day:d0,on:0,why:'시험 종료'},'u7').ok,'임시 공휴일 해제');L=RV.build(D,S);ok(L.batches.filter(b=>ids.includes(b.id)).every(b=>b.due===d0),'해제하면 예정일 원복');}
  const vs=RV.bspSeed(D);if(vs){const e=RV.EI[vs.ent],P=RV.bspPers(D,vs.ent,8).find(p=>p.key===vs.key);ok(P&&RV.dueOf(e,P.to)<=T,'BSP 초과 입금 가상 사례 회차는 입금 예정일(영업일 보정)이 지난 회차');}}
console.log(fail?('실패 '+fail):'ALL PASS');process.exit(fail?1:0);
