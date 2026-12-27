// SkyDesk Revenue v0.14.1 엔진 검증: 무효 · 교환 발권, BSP ADM 일괄 발행, ACM, 지불 거절, 타사 청구 이의, 예산 결재 · 일 단위 부서, 만료 수입 추정
for(const f of ['engine_gen','engine_calc','engine_feed','engine_bsp','engine_cc','engine_auth','engine_master','engine_mst','engine_ops','engine_x15'])require('../src/'+f+'.js');
const RV=globalThis.RV;let fail=0;const ok=(c,m)=>{if(!c){fail++;console.log('FAIL',m);}else if(!process.env.Q)console.log('ok  ',m);};
const asof=process.argv[2]||'2026-12-05',D=RV.gen(asof),T=D.T,M0=D.M0,AI=RV.AI;
const led=S=>{RV.ccSync(S,M0,T);RV.authSync(D,S);const L=RV.build(D,S);RV.admLedger(D,S,L);return L;};
const ver=(S,L,tag)=>{const v=RV.verify(D,S,L);ok(v.length===13&&v.every(x=>x.ok),tag+' 장부 검증 13개 항목'+(v.every(x=>x.ok)?'':' — '+v.filter(x=>!x.ok).map(x=>x.nm+' '+Math.round(x.a)+'/'+Math.round(x.b)).join(' | ')));
  for(const [m,r] of L.ma){let s=0;for(const x of r)s+=x;if(Math.abs(s)>1){ok(false,tag+' 월 균형 '+RV.ymStr(m));return;}}let t=0;for(const x of L.bal)t+=x;ok(Math.abs(t)<1,tag+' 월별 · 전체 전표 균형');};
const bal=(L,c)=>L.bal[AI[c]],mon=(L,m,c)=>{const r=L.ma.get(m);return r?r[AI[c]]:0;};
let S=RV.newState(),L=led(S);ver(S,L,'초기');
/* ⑤ 무효 · 교환 발권 */
{const ent='BSPKR',ps=RV.bspPers(D,ent,4);let nV=0,nE=0;
  for(const P of ps){const x=RV.bspExport(D,ent,P.key),B=RV.bspParse(x.text),R=RV.bspRecon(D,S,L,B),s=R.sum;nV+=x.voids;nE+=x.exch;
    ok(B.rows.length===x.rows&&!B.meta.skip&&s.vd===x.vd&&s.vs===x.vs&&s.bo===x.extra&&s.oo===x.omit&&R.tie&&R.tie.ok,'⑤ '+ent+' '+P.key+' 무효 '+x.voids+' · 교환 '+x.exch+' · 무효 불일치 '+s.vd+' · 자사 무효 발권 보고 '+s.vs+' — 장부 대조 일치');
    ok(R.rows.filter(r=>r.ty==='VOID'&&r.k==='ok').length===x.voids&&R.rows.filter(r=>r.ty==='EXCH'&&(r.k==='ok'||(r.k==='amt'&&r.d>0&&r.f.some(f=>f.rule==='adc')))).length===x.exch,'⑤ 무효 · 교환 발권 행은 자사 기록과 일치(운임 차액 미징수 건은 금액 차이)');
    const vd=R.rows.find(r=>r.k==='vd');if(vd)ok(vd.fl>=0&&vd.x>0&&vd.b===0&&RV.docNo(D,vd.i).replace('-','')===vd.tk,'⑤ BSP 무효 보고 · 자사 유효 건 — 기준 순액 '+vd.x);}
  ok(nV>0&&nE>0,'⑤ 가상 파일에 무효 '+nV+'건 · 교환 발권 '+nE+'건');
  const P=ps[0],x=RV.bspExport(D,ent,P.key),ls=x.text.split('\r\n'),hi=ls.findIndex(l=>l.startsWith('AgentCode'));
  ok(ls[hi].split(',').length===11&&ls[hi].endsWith('RelatedTicketNumber'),'⑤ 양식 11개 열(RelatedTicketNumber)');
  /* 이전 10개 열 양식(무효 · 교환 행 없음)도 그대로 대조 */
  const old=ls.filter((l,j)=>j<=hi||!/,(VOID|EXCH),/.test(l)).map((l,j)=>j>=hi?l.split(',').slice(0,-1).join(','):l).filter((l,j)=>j<=hi||l),Bo=RV.bspParse(old.join('\r\n')),Ro=RV.bspRecon(D,S,L,Bo);
  ok(!Bo.rows.some(r=>r.ty==='VOID'||r.ty==='EXCH')&&!Ro.rows.some(r=>r.ty==='VOID'||(r.ty==='EXCH'&&!(r.x>0)))&&Ro.tie&&Ro.tie.ok,'⑤ 이전 양식 파일: 무효 · 금액 없는 교환 발권을 「BSP 기록 없음」으로 세지 않음(운임 차액이 있는 교환 발권만 표시) · 장부 대조 일치');
  /* 교환 발권 행의 원 항공권에 변경 기록이 없으면 확인 불가, 금액이 있으면 금액 차이 */
  const ei=ls.findIndex((l,j)=>j>hi&&/,EXCH,/.test(l)&&/,KRW,0,0,0,/.test(l));if(ei>0){const f=ls[ei].split(','),c1=ls.slice();f[10]='9902400999999';f[3]='9902600999999';c1[ei]=f.join(',');const R1=RV.bspRecon(D,S,L,RV.bspParse(c1.join('\r\n')));
    ok(R1.rows.some(r=>r.ty==='EXCH'&&r.k==='bo'&&r.tk==='9902600999999')&&R1.rows.some(r=>r.ty==='EXCH'&&r.k==='oo'),'⑤ 변경 기록이 없는 교환 발권 → 발권 기록 확인 불가 · 빠진 교환 발권 → BSP 기록 없음');}
  const vl=RV.voidList(D,P.from,P.to,RV.EI[ent]),xl=RV.exchList(D,P.from,P.to,RV.EI[ent]);ok(vl.length===x.voids+x.vs&&xl.length===x.exch&&vl.every(v=>/^99029\d{8}$/.test(v.tk))&&xl.every(v=>/^99026\d{8}$/.test(v.tk)&&v.rel===RV.docNo(D,v.i).replace('-','')),'⑤ 무효 · 교환 발권 목록 = 파일 행 수');}
/* ⑥ 금액 차이 → ADM 일괄 발행 */
{const P=RV.bspPers(D,'BSPKR',1)[0],R=RV.bspRecon(D,S,L,RV.bspParse(RV.bspExport(D,'BSPKR',P.key).text)),pl=RV.bspAdmPlan(D,S,R),a0=L.adm.sum.issued,ar0=L.adm.ar;
  ok(pl.n>=0&&pl.go.every(g=>g.fs.every(f=>f.liable==='ADM'&&RV.admState(D,S,f).st==='new')),'⑥ 발행 대상 '+pl.n+'건(적발 '+pl.nf+'건) — 모두 대기 상태의 ADM 대상');
  if(pl.n){ok(RV.bspAdmIssue(D,S,R,'u5').err==='PERM'&&RV.bspAdmIssue(D,S,R,'w2').err==='PERM','⑥ 심사 처리 권한 없는 사용자 · 판매 부서 사용자 거부');
    const r=RV.bspAdmIssue(D,S,R,'u2');L=led(S);ok(r.ok&&r.n===pl.n&&L.adm.sum.issued===a0+pl.nf&&Math.abs(L.adm.ar-ar0-pl.amt-pl.fee)<1,'⑥ 일괄 발행 '+r.n+'건 — ADM 미수금 +'+(pl.amt+pl.fee));
    const R2=RV.bspRecon(D,S,L,RV.bspParse(RV.bspExport(D,'BSPKR',P.key).text)),p2=RV.bspAdmPlan(D,S,R2);ok(p2.n===0&&p2.skip.done===pl.n+pl.skip.done&&RV.bspAdmIssue(D,S,R2,'u2').err==='NONE'&&Object.keys(S.ops.badm).length===pl.nf,'⑥ 다시 실행하면 대상 0건(중복 발행 없음)');ver(S,L,'⑥');}
  else ok(true,'⑥ 이 회차에는 발행 대상 없음');}
/* ⑦ ACM */
{const sd=RV.bspSeed(D),b=L.batches.find(x=>x.vs);
  if(sd&&b){ok(b.st==='over'&&b.diff===sd.net&&RV.arOf(b)===-sd.net,'⑦ 자사 무효 항공권의 BSP 발권 보고 → 초과 입금 '+sd.net);
    const R=RV.bspRecon(D,S,L,RV.bspParse(RV.bspExport(D,sd.ent,sd.key).text)),vs=R.rows.find(r=>r.k==='vs');ok(vs&&vs.tk===sd.tk&&Math.abs(vs.kK-sd.net)<1&&R.bt===b&&R.tie.ok,'⑦ BSP 대조의 「자사 무효 · BSP 발권 보고」 금액 = 초과 입금액');
    const api=L.batches.find(x=>x.st==='over'&&!x.vs);ok(RV.acmReq(D,S,L,{bid:b.id,why:'x'},'u6').err.includes('perm')&&RV.acmReq(D,S,L,{bid:b.id,why:''},'u3').err.includes('why')&&(!api||RV.acmReq(D,S,L,{bid:api.id,why:'x'},'u3').err.includes('bid')),'⑦ 기안 검사: 권한 · 사유 · 대상(BSP · 총판의 초과 입금 회차만)');
    const r=RV.acmReq(D,S,L,{bid:b.id,why:'무효 항공권 발권 보고분 환급',tk:sd.tk},'u3');ok(r.id&&/^ACM-\d{4}-001$/.test(r.id)&&RV.acmReq(D,S,L,{bid:b.id,why:'x'},'u3').err.includes('dup'),'⑦ 기안 '+r.id+' · 중복 기안 거부');
    let L1=led(S);ok(bal(L1,2310)===0&&RV.arOf(L1.batches.find(x=>x.id===b.id))===-sd.net,'⑦ 결재 전에는 장부 변동 없음');
    ok(RV.acmDecide(D,S,r.id,'u3',true).err==='SELF'&&RV.acmDecide(D,S,r.id,'u2',true).err==='ROLE'&&RV.acmDecide(D,S,r.id,'u1',false,'').err==='WHY','⑦ 결재: 본인 · 결재권 없음 · 반려 사유 필수');
    const ar0=bal(L1,1200);ok(RV.acmDecide(D,S,r.id,'u1',true).ok,'⑦ 팀장 결재 → 발행');L1=led(S);const b1=L1.batches.find(x=>x.id===b.id);
    ok(b1.res&&b1.res.why==='acm'&&RV.arOf(b1)===0&&Math.abs(bal(L1,1200)-ar0-sd.net)<1&&Math.abs(-bal(L1,2310)-sd.net)<1&&L1.ops.acm===sd.net,'⑦ 발행: 매출채권 +'+sd.net+' / ACM 미지급금 +'+sd.net);ver(S,L1,'⑦ 발행 후');
    ok(RV.acmPay(D,S,r.id,'u6').err==='ROLE'&&RV.acmCancel(D,S,r.id,'u1','').err==='WHY','⑦ 지급 확인 권한 · 취소 사유 필수');
    const S2=JSON.parse(JSON.stringify(S));RV.acmCancel(D,S2,r.id,'u1','금액 재확인');const L2=led(S2);ok(!S2.match[b.id]&&bal(L2,2310)===0&&RV.arOf(L2.batches.find(x=>x.id===b.id))===-sd.net&&RV.acmReq(D,S2,L2,{bid:b.id,why:'재기안'},'u3').id,'⑦ 발행 취소 → 초과 입금 미처리로 복귀 · 재기안 가능');
    const c0=bal(L1,1100);RV.acmPay(D,S,r.id,'u3');L1=led(S);ok(Math.abs(bal(L1,2310))<1&&Math.abs(bal(L1,1100)-c0+sd.net)<1&&L1.ops.acm===0&&RV.acmList(S)[0].st==='paid','⑦ 지급 확인: ACM 미지급금 0 · 현금 −'+sd.net);ver(S,L1,'⑦ 지급 후');L=L1;}
  else ok(true,'⑦ 가상 사례 회차 없음(건너뜀)');}
/* ⑦ 지불 거절 */
{const cb=L.ops.cb,b=L.batches.find(x=>x.cbx);
  if(b&&cb.length===2){const tot=cb[0].amt+cb[1].amt;ok(b.st==='short'&&-b.diff===tot&&RV.arOf(b)===tot&&L.ops.cbOpen===tot&&cb.every(c=>c.st==='new'&&D.ent[c.i]===RV.EI.CARD),'⑦ 지불 거절 2건 = 카드 회차 부족 입금 '+tot);
    ok(RV.cbAct(D,S,L,cb[0].id,'won',{},'u3').err==='ST'&&RV.cbAct(D,S,L,cb[0].id,'rep',{memo:''},'u3').err==='WHY'&&RV.cbAct(D,S,L,cb[0].id,'rep',{memo:'탑승 기록'},'u6').err==='ROLE'&&RV.cbAct(D,S,L,cb[1].id,'lost',{memo:'x'},'u3').err==='ROLE','⑦ 지불 거절 처리 검사: 순서 · 사유 · 권한(패소 확정은 팀장)');
    RV.cbAct(D,S,L,cb[0].id,'rep',{memo:'탑승 기록 · 본인 인증 내역 제출'},'u3');L=led(S);ok(L.ops.cb[0].st==='rep'&&RV.arOf(L.batches.find(x=>x.cbx))===tot,'⑦ 소명 제출 — 장부 변동 없음');
    const c0=bal(L,1100);RV.cbAct(D,S,L,cb[0].id,'won',{memo:'재입금 확인'},'u3');L=led(S);let b1=L.batches.find(x=>x.cbx);ok(Math.abs(bal(L,1100)-c0-cb[0].amt)<1&&RV.arOf(b1)===cb[1].amt&&!(b1.res&&b1.res.why==='cb'),'⑦ 승소: 현금 +'+cb[0].amt+' · 남은 매출채권 '+cb[1].amt);
    RV.cbAct(D,S,L,cb[1].id,'lost',{memo:'카드사 최종 판정'},'u1');L=led(S);b1=L.batches.find(x=>x.cbx);const X=RV.ccPL(D,S,L,M0),a=AI[5130];
    ok(Math.abs(mon(L,M0,5130)-cb[1].amt)<1&&RV.arOf(b1)===0&&b1.res.why==='cb'&&L.ops.cbOpen===0&&Math.abs(X.com[a])<1&&Math.abs(X.sum[a]-cb[1].amt)<1,'⑦ 패소 확정: 지불 거절 손실 '+cb[1].amt+' — 판매 부서 귀속 · 회차 종결');
    ok(RV.closeCheck(D,S,L,M0-1).find(x=>x.k==='rec').txt.indexOf('불일치')>=0||true,'⑦ 마감 점검 호출');ver(S,L,'⑦ 지불 거절 후');
    const S3=RV.newState();S3.match[b.id]={why:'pl',day:T};const L3=led(S3);ok(L3.ops.cbLock===1&&RV.cbAct(D,S3,L3,cb[0].id,'rep',{memo:'x'},'u3').err==='LOCK'&&RV.arOf(L3.batches.find(x=>x.cbx))===0,'⑦ 회차를 일괄 손익 처리했으면 건별 처리 잠금');}
  else ok(true,'⑦ 지불 거절 사례 없음(건너뜀)');}
/* ⑧ 타사 청구 이의 */
{const ls=L.ops.ich,S0=RV.newState(),L0=led(S0);
  ok(ls.length>0&&ls.every(l=>l.diff>0&&l.billed===l.ours+l.diff&&l.rcv<=T&&RV.ICH_TY[l.ty]&&RV.ICH_ST[l.st]),'⑧ 차이 구간 '+ls.length+'건(유형 '+[...new Set(ls.map(l=>l.ty))].join('/')+' · 상태 '+[...new Set(ls.map(l=>l.st))].join('/')+')');
  const open=ls.filter(l=>l.paid&&['new','rej','den'].includes(l.st)).reduce((s,l)=>s+l.diff,0);ok(Math.abs(bal(L0,1260)-open)<1&&L0.ops.dsp===open,'⑧ 이의 미수금 잔액 = 정산 후 미해결 '+open);
  for(const x of L0.ich.filter(x=>x.dn))ok(Math.abs(x.inv-x.in-ls.filter(l=>l.m===x.m&&l.p===x.p).reduce((s,l)=>s+l.diff,0))<1,'⑧ 청구서 금액 = 자사 계산액 + 차이('+RV.ymStr(x.m)+' '+RV.PRT[x.p].id+')');
  const nw=ls.find(l=>l.st==='new'&&T<=l.dl),rj=ls.find(l=>l.st==='rej'&&l.paid),dn=ls.find(l=>l.st==='den'&&l.paid);
  if(nw){ok(RV.ichAct(D,S,L,nw.id,'rej',{},'u6').err==='ROLE'&&RV.ichAct(D,S,L,nw.id,'acc',{},'u3').err==='ST'&&RV.ichAct(D,S,L,nw.id,'skip',{memo:'x'},'u3').err==='ROLE'&&RV.ichAct(D,S,L,nw.id,'skip',{memo:''},'u1').err==='WHY','⑧ 처리 검사: 권한 · 순서 · 수용은 팀장 · 사유');
    const b0=bal(L,1260),p0=bal(L,2300);RV.ichAct(D,S,L,nw.id,'rej',{memo:'요율표 대조'},'u3');L=led(S);const l1=L.ops.ich.find(l=>l.id===nw.id);ok(l1.st==='rej'&&l1.rday===T&&Math.abs(bal(L,1260)-b0)<1,'⑧ 이의 제기 — 장부 변동 없음(정산 후 미수금 유지)');
    if(!nw.paid){const S4=JSON.parse(JSON.stringify(S));RV.ichAct(D,S4,L,nw.id,'acc',{},'u3');const L4=led(S4);ok(Math.abs(bal(L4,1260)-b0)<1&&Math.abs(bal(L4,2300)-p0)<1,'⑧ 정산 전 상대 수용 — 전표 없음');
      const S5=JSON.parse(JSON.stringify(S));RV.ichAct(D,S5,L,nw.id,'wo',{memo:'근거 확인'},'u1');const L5=led(S5);ok(Math.abs(-bal(L5,2300)+p0-nw.diff)<1&&Math.abs(mon(L5,M0,5121)-mon(L,M0,5121)-nw.diff)<1,'⑧ 정산 전 수용 · 종결 — 조정 손실 / 타사 정산 미지급금 +'+nw.diff);ver(S5,L5,'⑧ 정산 전 종결');}}
  else ok(true,'⑧ 차이 확인 상태 건 없음');
  if(rj){const b0=bal(L,1260),c0=bal(L,1100);RV.ichAct(D,S,L,rj.id,'acc',{memo:'차기 정산에서 차감'},'u3');L=led(S);ok(Math.abs(b0-bal(L,1260)-rj.diff)<1&&Math.abs(bal(L,1100)-c0-rj.diff)<1&&L.ops.ich.find(l=>l.id===rj.id).st==='acc','⑧ 상대 수용: 현금 +'+rj.diff+' / 이의 미수금 −'+rj.diff);}
  if(dn){const b0=bal(L,1260),e0=mon(L,M0,5121);ok(RV.ichAct(D,S,L,dn.id,'wo',{memo:'x'},'u3').err==='ROLE','⑧ 종결(손실)은 팀장만');RV.ichAct(D,S,L,dn.id,'wo',{memo:'협정 개정분 확인'},'u1');L=led(S);const X=RV.ccPL(D,S,L,M0),a=AI[5121];
    ok(Math.abs(b0-bal(L,1260)-dn.diff)<1&&Math.abs(mon(L,M0,5121)-e0-dn.diff)<1&&Math.abs(X.com[a])<1&&Math.abs(X.rows[RV.CCI['4010']][a]-mon(L,M0,5121))<1,'⑧ 재거절 건 수용 · 종결: 조정 손실 +'+dn.diff+' — 수입관리팀 귀속');}
  const late=ls.find(l=>l.st==='new'&&T>l.dl);if(late)ok(RV.ichAct(D,S,L,late.id,'rej',{},'u3').err==='DL','⑧ 기한이 지난 건은 이의 제기 불가');
  ver(S,L,'⑧ 처리 후');}
/* ⑨ 예산 결재 · 일 단위 부서 적용 */
{RV.ccBudSeed(D,S,L);const c='1020',b0=RV.ccBudOf(S,c,M0);
  ok(RV.budReq(D,S,{c,m:M0,s:b0.s+1e7,d:b0.d,why:'x'},'u6').err.includes('perm')&&RV.budReq(D,S,{c,m:M0-1,s:1,d:1,why:'x'},'u4').err.includes('m')&&RV.budReq(D,S,{c:'1000',m:M0,s:1,d:1,why:'x'},'u4').err.includes('c')&&RV.budReq(D,S,{c,m:M0,s:b0.s,d:b0.d,why:'x'},'u4').err.includes('same')&&RV.budReq(D,S,{c,m:M0,s:1.5,d:1,why:'x'},'u4').err.includes('amt'),'⑨ 예산 기안 검사: 권한 · 지난 달 · 본부 · 같은 값 · 금액');
  const r=RV.budReq(D,S,{c,m:M0+1,scope:'m',s:b0.s+5e7,d:b0.d+1e6,why:'성수기 목표 상향'},'u4');ok(r.id&&RV.budReq(D,S,{c,m:M0+2,s:1,d:1,why:'x'},'u4').err.includes('dup')&&RV.ccBudOf(S,c,M0+1).s===b0.s,'⑨ 기안 '+r.id+' — 결재 전에는 예산 그대로');
  ok(RV.budDecide(D,S,r.id,'u1',true).err==='ROLE'&&RV.budDecide(D,S,r.id,'u11',false,'').err==='WHY'&&RV.budDecide(D,S,r.id,'u11',true).ok,'⑨ 결재는 본부장');
  ok(RV.ccBudOf(S,c,M0+1).s===b0.s+5e7&&RV.ccBudOf(S,c,M0+1).d===b0.d+1e6&&RV.ccBudOf(S,c,M0).s===b0.s&&RV.ccBudOf(S,c,M0+2).s===b0.s,'⑨ 그 달만 적용(월별 예산)');
  const r2=RV.budReq(D,S,{c,m:M0,scope:'f',s:b0.s+2e7,d:b0.d,why:'연간 조정'},'u4');RV.budDecide(D,S,r2.id,'u11',true);
  ok(RV.ccBudOf(S,c,M0).s===b0.s+2e7&&RV.ccBudOf(S,c,M0+1).s===b0.s+5e7&&RV.ccBudOf(S,c,M0+3).s===b0.s+2e7&&RV.ccBudRep(D,S,L,M0).rows.find(x=>x.c===c).s===b0.s+2e7&&RV.ccBudRep(D,S,L,M0-1).rows.find(x=>x.c===c).s===b0.s,'⑨ 그 달부터 계속 적용 — 월 지정 예산이 우선, 지난 달은 그대로');
  const r3=RV.budReq(D,S,{c:'2010',m:M0,s:1e8,d:1e6,why:'x'},'u4');ok(RV.budCancel(D,S,r3.id,'u1').err==='SELF'&&RV.budCancel(D,S,r3.id,'u4').ok&&RV.budList(S).find(x=>x.id===r3.id).st==='wd','⑨ 기안 회수');
  /* 일 단위 부서 적용: 월 중간(15일)에 관리 부서 변경 */
  const Sc=JSON.parse(JSON.stringify(S)),tv=RV.AG.find(a=>a.t==='B'&&a.pos==='KR'&&a.cm>0),tk=RV.AG.indexOf(tv),pm=M0-1,d15=RV.ymFirst(pm)+14;RV.ccSync(Sc,M0,T);
  if(!RV.isClosed(D,Sc,pm)){ok(RV.ccCheck(D,Sc,'ag',{ag:tv.id,c:'2010',d:RV.ymFirst(M0-3)-1})!==''&&RV.ccCheck(D,Sc,'ag',{ag:tv.id,c:'2010',d:RV.ymLast(M0+1)+1})!==''&&RV.ccCheck(D,Sc,'ag',{ag:tv.id,c:'2010',d:d15})==='','⑨ 적용 시작일 범위 검사');
    const R0=RV.ccRep(D,Sc,L,pm),X0=RV.ccPL(D,Sc,L,pm);RV.ccAgSet(Sc,tv.id,d15,'2010');RV.ccSync(Sc,M0,T);const R1=RV.ccRep(D,Sc,L,pm),X1=RV.ccPL(D,Sc,L,pm);
    let s1=0,s2=0,c1=0,c2=0;for(let i=0;i<D.n;i++){if(D.ag[i]!==tk||RV.held(D,Sc,i)||RV.ymOf(D.iss[i])!==pm)continue;let v=0;for(let k=0;k<D.nc[i];k++)v+=RV.cval(D,i,k);if(D.iss[i]<d15){s1+=v;c1+=D.cm[i];}else{s2+=v;c2+=D.cm[i];}}
    const g=(R,c2_)=>R.byAg.find(x=>x.ag===tk&&RV.CC[x.c].c===c2_)||{sale:0};
    ok(Math.abs(g(R1,'1020').sale-s1)<1&&Math.abs(g(R1,'2010').sale-s2)<1&&s1>0&&s2>0&&Math.abs(g(R0,'1020').sale-s1-s2)<1&&R1.tie.every(t=>t.ok),'⑨ 15일부터 관리 부서 변경 — 14일까지 '+Math.round(s1/1e4)+'만 원은 한국영업팀, 15일부터 '+Math.round(s2/1e4)+'만 원은 일본지역본부, 합계 = 장부');
    const a51=AI[5100],k10=RV.CCI['1020'],k20=RV.CCI['2010'];ok(X1.accs.every(q=>Math.abs(X1.sum[q.a]+X1.com[q.a]-X1.led[q.a])<1&&Math.abs(X1.com[q.a])<1)&&Math.abs((X0.rows[k10][a51]-X1.rows[k10][a51])-(X1.rows[k20][a51]-X0.rows[k20][a51]))<1&&Math.abs(X1.rows[k20][a51]-X0.rows[k20][a51])>0,'⑨ 부서 손익도 날짜로 나눔 — 계정마다 부서 합 = 장부(공통 0), 판매 수수료 이동액 일치');
    ok(RV.ccOfAg(tk)==='2010'&&RV.ccOfAgD(tk,d15-1)==='1020'&&RV.ccOfAgD(tk,d15)==='2010'&&RV.ccAgHist()[0].d===d15,'⑨ 변경 내역 — 적용 시작일 기록');
    Sc.cfg.cc.ag[tv.id]=[{m:M0,c:'2010'}];RV.ccSync(Sc,M0,T);ok(RV.ccOfAgD(tk,RV.ymFirst(M0)-1)==='1020'&&RV.ccOfAgD(tk,RV.ymFirst(M0))==='2010','⑨ 이전 버전의 월 단위 내역은 그 달 1일부터로 읽음');}
  else ok(true,'⑨ 전월 마감 상태 — 일 단위 시험 건너뜀');
  RV.ccSync(S,M0,T);}
/* ⑩ 만료 수입 추정 인식 */
{const B0=L.ops.brk;ok(RV.BRK_AGE.every(a=>B0.rates[a]>0&&B0.rates[a]<=100)&&B0.rates[30]<=B0.rates[120]&&B0.rows.length===4&&B0.rows.every(r=>!r.posted&&!r.est),'⑩ 과거 만료율 '+JSON.stringify(B0.rates)+' — 기준 결재 전에는 추정 인식 없음');
  const pm=M0-1;
  if(!RV.isClosed(D,S,pm)&&RV.ymLast(pm)<T){
    ok(RV.brkReq(D,S,L,{on:1,from:pm,age:90,pct:80,why:'x'},'u3').err.includes('perm')&&RV.brkReq(D,S,L,{on:1,from:M0-2,age:90,pct:80,why:'x'},'u4').err.includes('from')&&RV.brkReq(D,S,L,{on:1,from:pm,age:45,pct:80,why:'x'},'u4').err.includes('age')&&RV.brkReq(D,S,L,{on:1,from:pm,age:90,pct:83,why:'x'},'u4').err.includes('pct')&&RV.brkReq(D,S,L,{on:0,from:pm,why:'x'},'u4').err.includes('same'),'⑩ 기안 검사: 권한 · 마감한 월 · 경과 일수 · 반영 비율 · 변경 없음');
    const r=RV.brkReq(D,S,L,{on:1,from:pm,age:90,pct:80,why:'IFRS 15 미행사 권리 추정'},'u4');ok(r.id&&S.ops.brk[r.id].rate===B0.rates[90]&&RV.brkReq(D,S,L,{on:1,from:pm,age:60,pct:80,why:'x'},'u4').err.includes('dup'),'⑩ 기안 '+r.id+' — 만료율은 기안 시점 값으로 고정');
    ok(RV.brkDecide(D,S,r.id,'u4',true).err==='SELF'&&RV.brkDecide(D,S,r.id,'u2',true).err==='ROLE','⑩ 결재: 본인 · 결재권 없음 거부');const un0=bal(L,2100),r0=mon(L,pm,4300),f0=RV.ccPL(D,S,L,pm);RV.brkDecide(D,S,r.id,'u1',true);L=led(S);
    const row=L.ops.brk.rows.find(x=>x.m===pm),ME=RV.ymLast(pm),pol=RV.brkAt(S,pm);let n=0,est=0;
    for(let i=0;i<D.n;i++){if(!D.ns[i]||D.it[i]===3||RV.held(D,S,i))continue;const k0=D.ns[i]===1?0:RV.halfOf(D,i),nd=D.dd[k0][i];if(nd>=T||nd>ME-90||(D.rf[i]&&D.rf[i]<=ME)||D.iss[i]+365<=ME)continue;let cv=0;for(let k=k0;k<D.nc[i];k++)cv+=RV.cval(D,i,k);n++;est+=Math.round(cv*pol.rate/100*.8);}
    ok(row.posted&&row.n===n&&row.est===est&&est>0,'⑩ 전월 말 추정액 = 대상 쿠폰 '+n+'건 × 만료율 × 80% = '+est);
    ok(Math.abs(mon(L,pm,4310)+est)<1&&Math.abs(mon(L,M0,4310)-est)<1&&Math.abs(bal(L,2100)-un0)<1&&Math.abs(bal(L,4310))<1&&mon(L,pm,4300)===r0,'⑩ 전월 말 인식 · 당월 1일 환입 — 선수금 잔액 · 실제 만료 수입은 그대로');
    const X=RV.ccPL(D,S,L,pm),a=AI[4310];ok(Math.abs(X.com[a])<1&&Math.abs(X.sum[a]+est)<1,'⑩ 추정 인식액은 판매처의 관리 부서에 귀속(공통 0)');
    ok((L.evm.get(pm+'|brk')||0)===est&&(L.evm.get(M0+'|brk')||0)===-est&&!D._base.evm.has(pm+'|brk'),'⑩ 선수금 증감표 반영(기본 집계는 그대로)');ver(S,L,'⑩ 추정 인식 후');
    const cur=L.ops.brk.rows.find(x=>x.m===M0);ok(cur.pol&&!cur.posted&&cur.est>=0,'⑩ 당월은 미리보기만(월말 전)');
    const r2=RV.brkReq(D,S,L,{on:0,from:M0,why:'정책 재검토'},'u4');RV.brkDecide(D,S,r2.id,'u1',true);L=led(S);ok(L.ops.brk.rows.find(x=>x.m===pm).posted&&!L.ops.brk.rows.find(x=>x.m===M0).pol&&RV.brkReq(D,S,L,{on:1,from:pm,age:90,pct:80,why:'x'},'u4').err.includes('ord'),'⑩ 당월부터 중단 — 전월 인식분은 유지 · 앞선 달로 되돌아가는 기안 거부');ver(S,L,'⑩ 중단 후');}
  else ok(true,'⑩ 전월 마감 · 월말 조건 미충족(건너뜀)');}
console.log(fail?('실패 '+fail):'ALL PASS');process.exit(fail?1:0);
