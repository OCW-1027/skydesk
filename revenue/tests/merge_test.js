// v0.19.0 저장 세대 합치기(RVPOP.merge3) 단위 시험 — node tests/merge_test.js
const fs=require('fs'),vm=require('vm'),path=require('path');
const w={location:{search:''}};const ctx={window:w,location:w.location,URLSearchParams,Storage:function(){},JSON};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','src','ui_pop0.js'),'utf8'),ctx);
const M=w.RVPOP.merge3;let F=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)F++;};
const J=x=>JSON.parse(JSON.stringify(x));
const base={dl:{a:1,del:1,same:'x'},auth:{seq:3,rec:{}},log:[{t:1,m:'a'},{t:2,m:'b'}],cfg:{acc:[{t:1,u:'u1'}],roles:['r1']},me:'u1',v:5};
const th=J(base);th.dl.b=2;delete th.dl.del;th.dl.same='t';th.auth.seq=4;th.log.push({t:4,m:'th'});th.cfg.roles=['r1','r2'];th.v=6;
const ou=J(base);ou.dl.c=3;ou.dl.same='o';ou.auth.seq=5;ou.log.push({t:3,m:'ou'});ou.v=6;ou.me='u2';
const r=M(base,ou,th);
ok(r.dl.a===1&&r.dl.b===2&&r.dl.c===3&&!('del' in r.dl),'양쪽 새 기록 · 한쪽 삭제');
ok(r.dl.same==='o','같은 기록은 ours');
ok(r.auth.seq===5&&r.v===6,'일련번호 · 판 번호는 큰 값');
ok(r.log.map(x=>x.m).join()==='a,b,ou,th','쌓기 목록: 양쪽 새 항목 · 시각 순');
ok(r.cfg.roles.join()==='r1,r2'&&r.me==='u2','한쪽만 바꾼 배열 · 값은 그쪽');
// 한쪽이 오래된 기록을 잘라 냄 → 되살리지 않음
const t2=J(base);t2.log.shift();t2.log.push({t:9,m:'t9'});const o2=J(base);o2.log.push({t:8,m:'o8'});
ok(M(base,o2,t2).log.map(x=>x.m).join()==='b,o8,t9','잘라 낸 기록은 되살리지 않음');
// 양쪽이 같은 숫자 값(금액 등)을 다르게 → ours(큰 값 아님)
ok(M({x:{amt:10}},{x:{amt:5}},{x:{amt:20}}).x.amt===5,'일반 숫자는 ours');
// ours가 지우고 theirs가 바꿈 → ours(삭제)
ok(!('k' in M({d:{k:1}},{d:{}},{d:{k:2}}).d),'ours 삭제가 이김');
// 변경 없음
ok(JSON.stringify(M(base,J(base),J(base)))===JSON.stringify(base),'변경 없음 그대로');
// R39-03: 같은 기록(ADM)을 양쪽이 다르게 바꾸면 이 탭 기록 전체 — 필드를 섞지 않음
{const b={adm:{x:{st:'issued',amt:60000}}},o={adm:{x:{st:'done',amt:65000,day:5}}},t={adm:{x:{st:'issued',amt:67000,cf:1}}};const r=M(b,o,t).adm.x;
 ok(r.st==='done'&&r.amt===65000&&r.day===5&&r.cf===undefined,'R39-03 같은 ADM 충돌 → 이 탭 기록 전체(65,000 수금, 확정 금액 섞지 않음)');}
{const b={ops:{acm:{a:{s:1}},seq:{A:3}}},o={ops:{acm:{a:{s:2,n:1}},seq:{A:4}}},t={ops:{acm:{a:{s:1,m:9},b:{s:1}},seq:{A:5}}};const r=M(b,o,t).ops;
 ok(r.acm.a.s===2&&r.acm.a.m===undefined&&r.acm.b.s===1&&r.seq.A===5,'R39-03 업무 기록 묶음(ops.*)도 기록 전체 · 다른 기록은 합침 · seq 묶음은 큰 값');}
// 설정 묶음(cfg)은 필드별로 합침
{const r=M({cfg:{us:{u1:{st:'on',nm:'a'}}}},{cfg:{us:{u1:{st:'off',nm:'a'}}}},{cfg:{us:{u1:{st:'on',nm:'b'}}}});ok(r.cfg.us.u1.st==='off'&&r.cfg.us.u1.nm==='b','설정 묶음은 필드별로 합침');}
// R39-04: 처리 순서 카운터 clk는 큰 값
ok(M({clk:0},{clk:1},{clk:4}).clk===4&&M({},{clk:1},{clk:4}).clk===4,'R39-04 처리 순서 clk는 큰 값(지연 초기화 포함)');
// R39-05: 공휴일 변경 이력(at, 앞에 쌓음) — 양쪽 새 이력 모두 · 새 항목이 앞 · 200건
{const old=[{cc:'KR',d:1,at:9}],b={ops:{hol:{x:{},log:old}}},o={ops:{hol:{x:{'KR|8':{on:1}},log:[{cc:'KR',d:8,at:10},...old]}}},t={ops:{hol:{x:{'KR|9':{on:1}},log:[{cc:'KR',d:9,at:10},...old]}}};const r=M(b,o,t).ops.hol;
 ok(r.x['KR|8']&&r.x['KR|9']&&r.log.length===3&&r.log[0].d===8&&r.log[1].d===9&&r.log[2].d===1,'R39-05 공휴일 달력 · 변경 이력 양쪽 모두(새 항목 앞)');
 const big=[];for(let i=0;i<200;i++)big.push({cc:'JP',d:i,at:1});const r2=M({ops:{hol:{log:big}}},{ops:{hol:{log:[{d:900,at:2},...big.slice(0,199)]}}},{ops:{hol:{log:[{d:901,at:2},...big.slice(0,199)]}}}).ops.hol.log;
 ok(r2.length===200&&r2[0].d===900&&r2[1].d===901,'R39-05 이력 200건 유지(오래된 것부터 잘림)');}
// R40-04: 같은 날 같은 사유의 추가 · 해제 · 재추가(똑같은 항목이 두 번)와 다른 탭의 새 이력 모두 남김
{const J=x=>JSON.stringify(x);const X={cc:'KR',d:8,on:1,nm:'임시',why:'시험',by:'u7',at:10},Y={cc:'KR',d:8,on:0,nm:'임시',why:'시험',by:'u7',at:10},Z={cc:'KR',d:9,on:1,nm:'임시2',why:'시험',by:'u7',at:10};
 const h=(log)=>({ops:{hol:{x:{},log}}});
 let r=M(h([]),h([X,Y,X]),h([Z])).ops.hol.log;ok(J(r)===J([X,Y,X,Z]),'R40-04 새 이력(추가 · 해제 · 재추가)과 다른 탭 이력 모두 — 같은 항목 두 번도 남김');
 r=M(h([X]),h([X,Y,X]),h([Z,X])).ops.hol.log;ok(J(r)===J([X,Y,Z,X]),'R40-04 base에 같은 항목이 있어도 위치로 맞춤(최신순)');
 const big=[];for(let i=0;i<200;i++)big.push({cc:'JP',d:i,at:1});r=M(h(big),h([X,Y,X,...big.slice(0,197)]),h([Z,...big.slice(0,199)])).ops.hol.log;
 ok(r.length===200&&J(r.slice(0,4))===J([X,Y,X,Z]),'R40-04 잘린 이력에서도 새 항목 넷이 앞 · 200건');}
// 처리 기록(뒤에 쌓음, t): 같은 내용 두 건도 모두
{const a={t:5,m:'같은 처리',u:'u1'};const r=M({log:[]},{log:[a,a]},{log:[{t:6,m:'b',u:'u2'}]}).log;ok(r.length===3&&r.filter(x=>x.m==='같은 처리').length===2,'R40-04 처리 기록의 같은 내용 두 건도 모두 남김');}
// R41-04: 양쪽 탭이 같은 내용의 새 이력을 각각 추가(목록이 똑같아짐) — 두 건 모두 남김
{const J=x=>JSON.stringify(x);const X={cc:'KR',d:8,on:1,nm:'임시',why:'시험',by:'u7',at:10},Y={cc:'KR',d:8,on:0,nm:'임시',why:'시험',by:'u7',at:10};
 const h=(log,extra)=>Object.assign({ops:{hol:{x:{},log}}},extra||{});
 let r=M(h([Y,X]),h([X,Y,X],{dl:{a:1}}),h([X,Y,X],{dl:{b:1}}));ok(J(r.ops.hol.log)===J([X,X,Y,X])&&r.dl.a===1&&r.dl.b===1,'R41-04 공휴일: 양쪽 같은 재추가 → 4건(기준 2 + 새 2) · 각 탭 다른 변경도 유지');
 r=M(h([Y,X]),h([X,Y,X]),h([X,Y,X]));ok(r.ops.hol.log.length===4,'R41-04 공휴일: 다른 변경 없이 양쪽 목록이 같아도 4건');
 const a={t:5,m:'같은 처리',u:'u1'};r=M({log:[],dl:{}},{log:[a],dl:{a:1}},{log:[a],dl:{b:1}});ok(r.log.length===2&&r.dl.a&&r.dl.b,'R41-04 처리 기록: 같은 t · 내용 새 기록 양쪽 → 2건');
 const big=[];for(let i=0;i<200;i++)big.push({cc:'JP',d:i,at:1});r=M(h(big),h([X,...big.slice(0,199)]),h([X,...big.slice(0,199)])).ops.hol.log;ok(r.length===200&&J(r.slice(0,2))===J([X,X]),'R41-04 잘린 이력에서도 최신순 · 200건');
 const L=[];for(let i=0;i<300;i++)L.push({t:i,m:'m'+i,u:'u'});const n={t:999,m:'n',u:'u'};r=M({log:L},{log:[...L.slice(1),n]},{log:[...L.slice(1),n]}).log;ok(r.length===300&&r.slice(-2).every(x=>x.m==='n'),'R41-04 처리 기록 300건 제한 · 새 두 건 끝에');}
// R42-03: 발생 표지(_n)가 붙은 새 항목은 내용이 기준과 같아도 구별 — 200건이 찬 이력에서 같은 쌍 반복
{const J=x=>JSON.stringify(x);const ad=d=>({cc:'KR',d,on:1,nm:'임시',why:'시험',by:'u7',at:5}),rl=d=>({cc:'KR',d,on:0,nm:'임시',why:'시험',by:'u7',at:5});
 const b=[];for(let i=0;i<100;i++)b.push(rl(8),ad(8));const h=log=>({ops:{hol:{x:{},log}}});
 const o=[Object.assign(rl(8),{_n:'a1'}),Object.assign(ad(8),{_n:'a2'}),...b.slice(0,198)],t=[Object.assign(ad(9),{_n:'b1'}),...b.slice(0,199)];
 const r=M(h(b),h(o),h(t)).ops.hol.log;ok(r.length===200&&J(r.slice(0,3).map(x=>x.d+':'+x.on))===J(['8:0','8:1','9:1']),'R42-03 200건 · 같은 쌍 반복 → 맨 앞 A 해제 · A 추가 · B 추가');
 const L=[{t:1,m:'x',u:'u'}],r2=M({log:L},{log:[...L,{t:2,m:'y',u:'u',_n:'p'}]},{log:[...L,{t:2,m:'y',u:'u',_n:'q'}]}).log;ok(r2.length===3,'R42-03 처리 기록: 같은 내용 · 다른 발생 표지 → 둘 다');}
// v0.20.7: mergeC — 합친 결과 + 「같은 기록을 양쪽이 다르게 바꾼」 경로 목록(저장 단계가 거절에 씀)
{const MC=w.RVPOP.mergeC;const b={adm:{x:{st:'disputed'},y:{st:'issued'}},dl:{a:1},cfg:{k:1},me:'u1',ops:{close:{m1:{on:1}}},log:[]};
 const o=J(b),t=J(b);o.adm.x={st:'upheld'};t.adm.x={st:'withdrawn'};o.adm.y={st:'done'};t.dl.b=2;
 let r=MC(b,o,t);ok(r.cf.length===1&&r.cf[0]==='adm.x'&&r.m.adm.y.st==='done'&&r.m.dl.b===2,'mergeC: 같은 ADM을 양쪽이 다르게 → 충돌 1건(adm.x) · 다른 기록은 그대로 합침');
 const o2=J(b),t2=J(b);o2.adm.x={st:'withdrawn'};t2.adm.x={st:'withdrawn'};ok(MC(b,o2,t2).cf.length===0,'mergeC: 양쪽이 같은 값으로 바꿈 → 충돌 아님');
 const o3=J(b),t3=J(b);o3.adm.y={st:'done'};t3.adm.x={st:'withdrawn'};ok(MC(b,o3,t3).cf.length===0,'mergeC: 서로 다른 기록 → 충돌 아님');
 const o4=J(b),t4=J(b);o4.cfg.k=2;t4.cfg.k=3;o4.me='u2';t4.me='u3';ok(MC(b,o4,t4).cf.length===0,'mergeC: 설정 · 현재 사용자는 충돌로 보지 않음(이 탭 값)');
 const o5=J(b),t5=J(b);delete o5.adm.x;t5.adm.x={st:'withdrawn'};ok(MC(b,o5,t5).cf.join()==='adm.x','mergeC: 한쪽 삭제 · 한쪽 변경 → 충돌');
 const o6=J(b),t6=J(b);o6.ops.close.m1={on:0};t6.ops.close.m1={on:2};o6.adm.z={st:'new'};t6.adm.z={st:'hold'};ok(MC(b,o6,t6).cf.sort().join()==='adm.z,ops.close.m1','mergeC: 운영 기록 · 양쪽이 새로 만든 같은 열쇠 → 충돌');
 ok(MC(b,o,t).cf.length===1&&M(b,o,t).adm.x.st==='upheld','mergeC 뒤에도 merge3 단독 동작은 그대로(이 탭 값)');}
// v0.20.8(R46-04): 일련번호 다시 매김(reseq) — 두 탭이 각자 만든 새 건의 번호가 겹치면 이 탭 번호를 다른 탭 번호 뒤로. 기존 기록 충돌은 그대로 충돌
{const RS=w.RVPOP.reseq,MC=w.RVPOP.mergeC,Q=JSON.stringify;
 const b={ops:{seq:{GVS:1,ACM:2},gv:{'GV-2612-901':{amt:1}},acm:{'ACM-2612-002':{n:2}}},fix:{seq:0,req:{}},mst:{seq:0,req:{}},auth:{seq:0,rec:{},req:{}},cfg:{seq:0,add:[],roles:['r1']},log:[],clk:0};
 const o=J(b);o.ops.seq.GVS=3;o.ops.gv['GV-2612-902']={amt:100};o.ops.gv['GV-2612-903']={amt:300};o.log.push({t:5,m:'판매 GV-2612-902'});
 const t=J(b);t.ops.seq.GVS=2;t.ops.gv['GV-2612-902']={amt:200};
 let r=RS(b,J(o),t),m=MC(b,r.o,t);
 ok(m.cf.length===0&&Object.keys(m.m.ops.gv).sort().join()==='GV-2612-901,GV-2612-902,GV-2612-903,GV-2612-904'&&m.m.ops.gv['GV-2612-902'].amt===200&&m.m.ops.gv['GV-2612-903'].amt===100&&m.m.ops.gv['GV-2612-904'].amt===300&&m.m.ops.seq.GVS===4,'reseq: 상품권 — 이 탭의 새 번호 2건을 다른 탭 번호 뒤로 · 충돌 없음 · 카운터 = 발행 수의 합');
 ok(m.m.log[0].m==='판매 GV-2612-903'&&Q(r.ren.slice().sort())===Q([['GV-2612-902','GV-2612-903'],['GV-2612-903','GV-2612-904']]),'reseq: 처리 기록 문구의 번호도 함께 · 바뀐 번호 목록');
 ok(MC(b,J(o),t).cf.join()==='ops.gv.GV-2612-902','reseq 없이는 같은 번호가 충돌로 보임(이전 동작 확인)');
 const o2=J(b),t2=J(b);o2.ops.seq.GVS=2;o2.ops.gv['GV-2612-902']={amt:1};ok(Q(RS(b,J(o2),t2).o)===Q(o2)&&RS(b,J(o2),t2).ren.length===0,'reseq: 한쪽만 새 번호를 냈으면 그대로');
 const o3=J(b),t3=J(b);o3.ops.seq.ACM=3;o3.ops.acm['ACM-2612-003']={n:3,why:'a'};t3.ops.seq.ACM=4;t3.ops.acm['ACM-2612-003']={n:3,why:'b'};t3.ops.acm['ACM-2612-004']={n:4};
 r=RS(b,J(o3),t3);m=MC(b,r.o,t3);ok(m.cf.length===0&&m.m.ops.acm['ACM-2612-005'].why==='a'&&m.m.ops.acm['ACM-2612-005'].n===5&&m.m.ops.acm['ACM-2612-003'].why==='b'&&m.m.ops.seq.ACM===5,'reseq: 문서 번호(ACM) — 번호 필드 n도 함께');
 const o4=J(b),t4=J(b);o4.auth.seq=1;o4.auth.req['AR-2612-041']={st:'sub',aid:1,rec:{id:'FB-2612-201'}};o4.fix.seq=1;o4.fix.req['FX-2612-001']={i:1};o4.mst.seq=1;o4.mst.req['BM-2612-001']={n:1};
 t4.auth.seq=1;t4.auth.req['AR-2612-041']={st:'sub',rec:{id:'FB-2612-201'}};t4.fix.seq=2;t4.fix.req['FX-2612-001']={i:7};t4.fix.req['FX-2612-002']={i:8};t4.mst.seq=1;t4.mst.req['BM-2612-001']={n:1,k:'t'};
 r=RS(b,J(o4),t4,S=>new Set(Object.values(S.auth.req).map(q=>q.rec.id)));m=MC(b,r.o,t4);
 ok(m.cf.length===0&&m.m.auth.req['AR-2612-042'].rec.id==='FB-2612-202'&&m.m.auth.seq===2&&m.m.fix.req['FX-2612-003'].i===1&&m.m.fix.seq===3&&m.m.mst.req['BM-2612-002'].n===2&&m.m.mst.seq===2,'reseq: 기안(AR) · 자동 부여 증빙 번호 · 정정(FX) · 기준 정보(BM)');
 const o5=J(b),t5=J(b);o5.cfg.seq=1;o5.cfg.add.push({id:'x1',uid:'rv-n01',nm:'가'});t5.cfg.seq=1;t5.cfg.add.push({id:'x1',uid:'rv-n01',nm:'나'});t5.cfg.roles.push('r2');o5.cfg.roles.push('r3');
 r=RS(b,J(o5),t5);m=MC(b,r.o,t5);ok(Q(m.m.cfg.add)===Q([{id:'x1',uid:'rv-n01',nm:'나'},{id:'x2',uid:'rv-n02',nm:'가'}])&&m.m.cfg.seq===2&&m.m.cfg.roles.join()==='r1,r2,r3','reseq + 목록 합치기: 두 탭이 각자 추가한 사용자 · 역할이 모두 남음');
 const o6=J(b),t6=J(b);o6.cfg.roles=[];t6.cfg.roles=['r1','r9'];ok(M(b,o6,t6).cfg.roles.join()==='r9','목록 합치기: 이 탭이 지운 항목은 빼고 다른 탭의 새 항목은 넣음');
 const b7=J(b);b7.cfg.add=[{id:'x1',nm:'a'},{id:'x2',nm:'b'}];const o7=J(b7),t7=J(b7);o7.cfg.add[0].nm='a2';t7.cfg.add[1].nm='b2';t7.cfg.add=t7.cfg.add.filter(x=>x.id!=='x0');
 ok(Q(M(b7,o7,t7).cfg.add)===Q([{id:'x1',nm:'a2'},{id:'x2',nm:'b2'}]),'목록 합치기: 서로 다른 항목을 고치면 둘 다 반영');
 const o8=J(b),t8=J(b);o8.ops.gv['GV-2612-901']={amt:5};t8.ops.gv['GV-2612-901']={amt:6};ok(MC(b,RS(b,J(o8),t8).o,t8).cf.join()==='ops.gv.GV-2612-901','reseq 뒤에도 기존 같은 기록을 양쪽이 다르게 바꾸면 충돌');}
// v0.20.9(R47-03 · 04 · 05): 번호 다시 매김은 새 기록과 그 번호 필드 · 이번에 남긴 처리 기록만 / 수기 승인 번호는 바꾸지 않음 / 합친 뒤 업무 중복(dups)
{const RS=w.RVPOP.reseq,MC=w.RVPOP.mergeC,DU=w.RVPOP.dups,Q=JSON.stringify;
 const b={ops:{seq:{GVS:0},gv:{}},auth:{seq:1,rec:{'GV-2612-901':{id:'GV-2612-901',pct:80}},req:{'AR-2612-041':{st:'apv',rec:{id:'GV-2612-901'}}}},fix:{seq:0,req:{}},mst:{seq:0,req:{}},cfg:{seq:0,add:[],alog:[]},log:[{t:1,m:'승인 번호 GV-2612-901를 결재했습니다.',_n:1}],clk:0};
 const o=J(b);o.ops.seq.GVS=1;o.ops.gv['GV-2612-901']={amt:200000,buyer:'나',memo:'외부 증빙 GV-2612-901-X · 참고 GV-2612-901'};o.log.push({t:2,m:'상품권 GV-2612-901 판매',_n:2});o.log.push({t:3,m:'증빙 GV-2612-901-X 첨부',_n:3});
 const t=J(b);t.ops.seq.GVS=1;t.ops.gv['GV-2612-901']={amt:100000,buyer:'가'};t.log.push({t:2,m:'상품권 판매',_n:9});
 const r=RS(b,J(o),t),m=MC(b,r.o,t);
 ok(m.cf.length===0&&m.m.ops.gv['GV-2612-901'].buyer==='가'&&m.m.ops.gv['GV-2612-902'].buyer==='나'&&m.m.ops.seq.GVS===2,'R47-03 상품권 두 건 — 나중 저장 쪽만 다음 번호');
 ok(Q(m.m.auth.rec)===Q(b.auth.rec)&&Q(m.m.auth.req)===Q(b.auth.req)&&m.m.log[0].m===b.log[0].m,'R47-03 같은 글자의 기존 승인 번호 · 결재된 기안 · 이전 처리 기록은 그대로');
 ok(m.m.ops.gv['GV-2612-902'].memo==='외부 증빙 GV-2612-901-X · 참고 GV-2612-901','R47-03 사용자가 적은 메모는 바꾸지 않음');
 const lg=m.m.log.map(e=>e.m);ok(lg.includes('상품권 GV-2612-902 판매')&&lg.includes('증빙 GV-2612-901-X 첨부'),'R47-03 이번에 남긴 처리 기록의 번호만 함께(다른 번호의 일부인 글자는 그대로) '+Q(lg));
 // 수기 승인 번호(aid 없음)는 바꾸지 않음 → 합친 결과에 같은 번호 기안이 둘 = 업무 중복. 자동 부여(aid)는 다음 번호
 const b2={auth:{seq:0,rec:{},req:{}},ops:{seq:{},acm:{},brk:{},bud:{}},mst:{seq:0,req:{}},fix:{seq:0,req:{}},log:[],clk:0},us=S=>new Set(Object.values(S.auth.req).filter(q=>q.st==='sub').map(q=>q.rec.id));
 const mk=(aid,id,pct)=>{const x=J(b2);x.auth.seq=1;x.auth.req['AR-2612-041']=Object.assign({st:'sub',rec:{id,pct}},aid?{aid:1}:{});return x;};
 let o2=mk(0,'GV-2612-301',90),t2=mk(0,'GV-2612-301',80),r2=RS(b2,J(o2),t2,us),m2=MC(b2,r2.o,t2);
 ok(m2.cf.length===0&&m2.m.auth.req['AR-2612-041'].rec.pct===80&&m2.m.auth.req['AR-2612-042'].rec.id==='GV-2612-301'&&[...DU(m2.m).keys()].join()==='승인 번호 GV-2612-301'&&DU(t2).size===0,'R47-04 수기 승인 번호는 바꾸지 않음 — 같은 번호 기안 둘은 업무 중복으로 잡힘');
 o2=mk(1,'GV-2612-201',90);t2=mk(1,'GV-2612-201',80);r2=RS(b2,J(o2),t2,us);m2=MC(b2,r2.o,t2);
 ok(m2.m.auth.req['AR-2612-042'].rec.id==='GV-2612-202'&&DU(m2.m).size===0,'R47-04 자동 부여 번호는 다음 빈 번호로 — 중복 아님');
 o2=mk(0,'GV-EXT-1',90);t2=J(b2);t2.auth.rec['GV-EXT-1']={id:'GV-EXT-1',pct:80};m2=MC(b2,RS(b2,J(o2),t2,us).o,t2);ok([...DU(m2.m).keys()].join()==='승인 번호 GV-EXT-1','R47-04 다른 탭이 먼저 등록한 번호의 새 기안도 업무 중복');
 // 업무 중복 규칙
 const S5=J(b2);S5.mst.req={a:{st:'sub',k:'yq',key:3},b:{st:'sub',k:'yq',key:3},c:{st:'sub',k:'yq',key:4},d:{st:'ret',k:'yq',key:4}};S5.ops.acm={a:{st:'sub',bid:'B1'},b:{st:'iss',bid:'B1'},c:{st:'ret',bid:'B2'},d:{st:'sub',bid:'B2'}};
 S5.ops.brk={a:{st:'sub'},b:{st:'sub'},c:{st:'ok'}};S5.ops.bud={a:{st:'sub',c:'1100'},b:{st:'sub',c:'1100'},c:{st:'sub',c:'1200'}};S5.fix.req={a:{st:'sub',i:7,more:[8]},b:{st:'sub',i:8},c:{st:'apv',i:7}};
 S5.auth.req={a:{st:'sub',rev:1,rec:{id:'X1'}},b:{st:'sub',rev:1,rec:{id:'X1'}}};
 ok([...DU(S5).keys()].sort().join('|')===['ACM B1','기준 정보 yq 3','승인 번호 조건 변경 X1','예산 1100','정정 요청 8','추정 수익 기준'].sort().join('|'),'R47-05 업무 중복 규칙 6종(진행 중인 같은 대상만) '+[...DU(S5).keys()].join('|'));
 // 대상이 다른 새 문서 두 건은 중복 아님
 const o6=J(b2),t6=J(b2);o6.ops.seq.ACM=1;o6.ops.acm['ACM-2612-001']={st:'sub',bid:'B1',n:1};t6.ops.seq.ACM=1;t6.ops.acm['ACM-2612-001']={st:'sub',bid:'B2',n:1};const m6=MC(b2,RS(b2,J(o6),t6).o,t6);
 ok(m6.cf.length===0&&Object.keys(m6.m.ops.acm).length===2&&DU(m6.m).size===0,'R47-05 대상이 다른 ACM 두 건은 둘 다 남음');
 const o7=J(o6),t7=J(t6);t7.ops.acm['ACM-2612-001'].bid='B1';const m7=MC(b2,RS(b2,J(o7),t7).o,t7);ok([...DU(m7.m).keys()].join()==='ACM B1','R47-05 같은 정산 회차의 ACM 두 건은 업무 중복');}
// v0.20.10(R48-03 · 05)
{const RS=w.RVPOP.reseq,MC=w.RVPOP.mergeC,DU=w.RVPOP.dups,Q=JSON.stringify;
 const b={auth:{seq:0,rec:{},req:{}},ops:{seq:{},acm:{},brk:{},bud:{}},mst:{seq:0,req:{}},fix:{seq:0,req:{}},log:[],clk:0};
 // 다른 탭이 먼저 파일로 등록한 번호와 이 탭의 자동 부여 기안 번호가 겹침 → 자동 부여분을 다음 번호로(화면 쪽 목록 used가 그 번호를 모르더라도)
 const o=J(b);o.auth.seq=1;o.auth.req['AR-2612-041']={st:'sub',aid:1,rec:{id:'GV-2612-201',pct:70}};o.log.push({t:1,m:'승인 번호 GV-2612-201 기안을 상신했습니다.'});
 const t=J(b);t.auth.rec['GV-2612-201']={id:'GV-2612-201',pct:80,src:'file'};
 let r=RS(b,J(o),t,()=>new Set()),m=MC(b,r.o,t);
 ok(m.cf.length===0&&m.m.auth.req['AR-2612-041'].rec.id==='GV-2612-202'&&m.m.auth.rec['GV-2612-201'].pct===80&&DU(m.m).size===0&&m.m.log[0].m==='승인 번호 GV-2612-202 기안을 상신했습니다.','R48-03 먼저 등록된 번호와 겹친 자동 부여 기안은 다음 번호로(등록 번호 유지 · 이력 문구 포함)');
 const o2=J(o);delete o2.auth.req['AR-2612-041'].aid;r=RS(b,J(o2),t,()=>new Set());m=MC(b,r.o,t);
 ok(m.m.auth.req['AR-2612-041'].rec.id==='GV-2612-201'&&[...DU(m.m).keys()].join()==='승인 번호 GV-2612-201','R48-03 수기 번호는 그대로 — 등록 번호와 겹치면 업무 중복');
 const o3=J(o),t3=J(t);t3.auth.rec['GV-2612-202']={id:'GV-2612-202'};t3.auth.req['AR-2612-050']={st:'sub',rec:{id:'GV-2612-203'}};r=RS(b,J(o3),t3);
 ok(r.o.auth.req['AR-2612-041'].rec.id==='GV-2612-204','R48-03 다음 빈 번호는 다른 탭의 등록 번호 · 결재 대기 번호를 모두 건너뜀(used 없이도)');
 // 이미 중복이 있는 대상에 문서가 하나 더 늘어도 거절 / 기존 중복과 무관한 저장은 허용
 const th=J(b);th.mst.seq=2;th.mst.req={'BM-2612-001':{st:'sub',k:'fare',key:0,n:1},'BM-2612-002':{st:'sub',k:'fare',key:0,n:2}};
 const mg=J(th);mg.mst.req['BM-2612-003']={st:'sub',k:'fare',key:0,n:3};const d0=DU(th),d1=DU(mg),nw=[...d1.keys()].filter(k=>[...d1.get(k)].some(id=>!d0.get(k)||!d0.get(k).has(id)));
 ok(d0.size===1&&nw.join()==='기준 정보 fare 0'&&[...d1.get('기준 정보 fare 0')].length===3,'R48-05 중복이 이미 있던 대상에 새 문서가 늘면 새 중복으로 잡힘(문서 번호 묶음으로 비교)');
 const mg2=J(th);mg2.mst.req['BM-2612-003']={st:'sub',k:'fare',key:1,n:3};const d2=DU(mg2);ok([...d2.keys()].filter(k=>[...d2.get(k)].some(id=>!d0.get(k)||!d0.get(k).has(id))).length===0,'R48-05 기존 중복과 무관한 새 문서는 중복 아님');
 const S9=J(b);S9.auth.rec.X1={id:'X1'};S9.auth.req.a={st:'sub',rec:{id:'X1'}};ok(Q([...DU(S9).get('승인 번호 X1')].sort())===Q(['(등록)','a']),'dups: 등록된 번호의 기안 — 등록과 기안의 묶음');}
// v0.20.10: 이전 버전 사본에서 받은 새 기록이 다른 탭 상태에도 같은 내용으로 있으면 같은 문서(다시 매기지 않음) — 이 탭이 직접 만든 기록은 내용이 같아도 별개
{const RS=w.RVPOP.reseq,MC=w.RVPOP.mergeC;
 const b={ops:{seq:{GVS:0},gv:{}},log:[],clk:0},F=J(b);F.ops.seq.GVS=1;F.ops.gv['GV-2612-901']={amt:220000,buyer:'구판'};
 const o=J(F);o.ops.seq.GVS=2;o.ops.gv['GV-2612-902']={amt:330000,buyer:'이 탭'};
 const t=J(F);t.ops.seq.GVS=2;t.ops.gv['GV-2612-902']={amt:440000,buyer:'다른 탭'};
 let r=RS(b,J(o),t,null,F),m=MC(b,r.o,t);
 ok(m.cf.length===0&&Object.keys(m.m.ops.gv).sort().join()==='GV-2612-901,GV-2612-902,GV-2612-903'&&m.m.ops.gv['GV-2612-901'].buyer==='구판'&&m.m.ops.gv['GV-2612-902'].buyer==='다른 탭'&&m.m.ops.gv['GV-2612-903'].buyer==='이 탭'&&m.m.ops.seq.GVS===3,'reseq(F0): 이전 버전 사본에서 받은 판매는 한 건으로 · 이 탭의 판매만 다음 번호 · 카운터 3');
 const o2=J(b),t2=J(b);o2.ops.seq.GVS=1;o2.ops.gv['GV-2612-901']={amt:1,buyer:'같음'};t2.ops.seq.GVS=1;t2.ops.gv['GV-2612-901']={amt:1,buyer:'같음'};r=RS(b,J(o2),t2);m=MC(b,r.o,t2);
 ok(Object.keys(m.m.ops.gv).length===2&&m.m.ops.seq.GVS===2,'reseq: 두 탭이 각자 만든 기록은 내용이 같아도 별개 문서(둘 다 남음)');}
// v0.20.11(R49-02): 새 번호가 아직 옮기지 않은 다른 새 기록의 원래 번호와 겹침(906→905 · 905→904 · 904→903) — 세 판매 모두 남고 처리 기록 번호는 한 번만 바뀜
{const RS=w.RVPOP.reseq,MC=w.RVPOP.mergeC,Q=JSON.stringify;
 const b={ops:{seq:{GVS:1},gv:{'GV-2612-901':{amt:1,buyer:'기존'}}},log:[],clk:0};
 const o=J(b);o.ops.seq.GVS=6;o.ops.gv['GV-2612-904']={amt:140000,buyer:'구판 140'};o.ops.gv['GV-2612-905']={amt:150000,buyer:'구판 150'};o.ops.gv['GV-2612-906']={amt:160000,buyer:'구판 160'};
 o.log.push({t:1,m:'판매 GV-2612-904'},{t:2,m:'판매 GV-2612-905'},{t:3,m:'판매 GV-2612-906 (GV-2612-905 다음)'});
 const t=J(b);t.ops.seq.GVS=2;t.ops.gv['GV-2612-902']={amt:220000,buyer:'다른 탭'};
 const r=RS(b,J(o),t),m=MC(b,r.o,t),g=m.m.ops.gv,sum=Object.values(g).reduce((a,x)=>a+x.amt,0);
 ok(m.cf.length===0&&Object.keys(g).sort().join()==='GV-2612-901,GV-2612-902,GV-2612-903,GV-2612-904,GV-2612-905'&&g['GV-2612-903'].buyer==='구판 140'&&g['GV-2612-904'].buyer==='구판 150'&&g['GV-2612-905'].buyer==='구판 160'&&sum===1+220000+450000&&m.m.ops.seq.GVS>=5,'R49-02 새 번호가 다른 새 기록의 원래 번호와 겹쳐도 세 판매 모두 남음(합계 +450,000)');
 ok(Q(m.m.log.map(x=>x.m))===Q(['판매 GV-2612-903','판매 GV-2612-904','판매 GV-2612-905 (GV-2612-904 다음)']),'R49-02 처리 기록 번호는 원래 문구에서 한 번만 바뀜(연쇄 치환 없음)');
 const o2=J(b);o2.ops.seq.GVS=3;o2.ops.gv['GV-2612-902']={amt:5,buyer:'a'};o2.ops.gv['GV-2612-903']={amt:6,buyer:'b'};const t2=J(b);t2.ops.seq.GVS=2;t2.ops.gv['GV-2612-902']={amt:7,buyer:'c'};
 const m2=MC(b,RS(b,J(o2),t2).o,t2);ok(m2.cf.length===0&&Object.keys(m2.m.ops.gv).length===4&&m2.m.ops.gv['GV-2612-903'].buyer==='a'&&m2.m.ops.gv['GV-2612-904'].buyer==='b','R49-02 연속 번호(902 · 903 → 903 · 904)도 둘 다 남음');}
// v0.20.13(R51-01): logsIn — 최신 사본이 앞 사본을 이어받았는지(앞 사본이 남긴 처리 기록이 모두 있음)
{const LI=w.RVPOP.logsIn;const G={log:[{t:1,m:'a'}]},F1={log:[{t:1,m:'a'},{t:2,m:'판매 220,000원'}]},F2={log:[{t:1,m:'a'},{t:2,m:'판매 220,000원'},{t:3,m:'판매 취소'}]},X={log:[{t:1,m:'a'},{t:9,m:'다른 판매'}]};
 ok(LI(G,F1,F2)===true&&LI(G,F1,X)===false&&LI(G,G,F2)===false&&LI(G,F1,G)===false,'R51-01 logsIn: 이어 쓴 사본은 true · 따로 쓴 사본은 false · 새 기록이 없으면 false(확인할 수 없음)');}
// v0.20.14(R52-01): logsAfter — 최신 사본에 앞 사본 뒤의 처리 기록이 더 있을 때만 「이어 씀」. 기록이 같으면 순서를 알 수 없음(false)
{const LA=w.RVPOP.logsAfter;const G={log:[{t:1,m:'a'}]},A={log:[{t:1,m:'a'},{t:2,m:'판매'}],me:'u1'},B={log:[{t:1,m:'a'},{t:2,m:'판매'}],me:'u4'},C={log:[{t:1,m:'a'},{t:2,m:'판매'},{t:3,m:'판매 취소'}]};
 ok(LA(G,A,C)===true&&LA(G,A,B)===false&&LA(G,B,A)===false&&LA(G,C,A)===false&&LA(G,G,C)===false,'R52-01 logsAfter: 기록이 더 있는 사본만 이어 씀 · 기록이 같은 두 사본(사용자 전환)은 순서를 알 수 없음');}
// v0.20.17(R55-01): logsHead — 사본의 앞쪽 처리 기록 일부만 상대에 있어도(앞 사본이 먼저 확정됨) 같은 계보. 뒤 기록만 있으면(순서가 섞임) false
{const LH=w.RVPOP.logsHead;const G={log:[{t:1,m:'a'}]},F1={log:[{t:1,m:'a'},{t:2,m:'판매 220'}]},F2={log:[{t:1,m:'a'},{t:2,m:'판매 220'},{t:3,m:'판매 440'}]},T3={log:[{t:1,m:'a'},{t:3,m:'판매 440'}]},X={log:[{t:1,m:'a'},{t:9,m:'다른 판매'}]};
 ok(LH(G,F2,F1)===true&&LH(G,F1,F2)===true&&LH(G,F2,T3)===false&&LH(G,F2,X)===false&&LH(G,G,F2)===false,'R55-01 logsHead: 앞쪽 일부가 있으면 true · 전부 있으면 true · 뒤 기록만 있거나 따로 쓴 사본은 false');}
// v0.20.17(R55-01): reseq — 사본의 공통 판매가 다른 탭에서 이미 다른 번호로 확정됐으면 그 번호를 같은 문서로, 사본의 새 판매만 다음 번호로
{const RS=w.RVPOP.reseq,MC=w.RVPOP.mergeC;
 const b={ops:{seq:{GVS:1},gv:{'GV-2612-901':{amt:1}}},fix:{seq:0,req:{}},mst:{seq:0,req:{}},auth:{seq:0,rec:{},req:{}},cfg:{seq:0,add:[],roles:['r1']},log:[],clk:0};
 const S220={buyer:'B',amt:220000,by:'u1'},S440={buyer:'B',amt:440000,by:'u1'},S100={buyer:'A',amt:100000,by:'u1'};
 const F=J(b);F.ops.seq.GVS=3;F.ops.gv['GV-2612-902']=J(S220);F.ops.gv['GV-2612-903']=J(S440);
 const t=J(b);t.ops.seq.GVS=3;t.ops.gv['GV-2612-902']=J(S100);t.ops.gv['GV-2612-903']=J(S220);
 let r=RS(b,J(F),t,null,J(F)),m=MC(b,r.o,t),g=m.m.ops.gv;
 ok(m.cf.length===0&&Object.keys(g).sort().join()==='GV-2612-901,GV-2612-902,GV-2612-903,GV-2612-904'&&g['GV-2612-902'].amt===100000&&g['GV-2612-903'].amt===220000&&g['GV-2612-904'].amt===440000&&m.m.ops.seq.GVS===4,'R55-01 reseq: 번호가 옮겨진 공통 판매는 한 건(903) · 새 판매만 904 · 카운터 4');
 const t2=J(b);t2.ops.seq.GVS=2;t2.ops.gv['GV-2612-902']=J(S220);r=RS(b,J(F),t2,null,J(F));m=MC(b,r.o,t2);g=m.m.ops.gv;
 ok(m.cf.length===0&&Object.keys(g).length===3&&g['GV-2612-902'].amt===220000&&g['GV-2612-903'].amt===440000&&m.m.ops.seq.GVS===3,'R55-01 reseq: 같은 번호로 확정된 공통 판매 한 건 · 새 판매 903');
 r=RS(b,J(F),t,null,null);m=MC(b,r.o,t);
 ok(Object.keys(m.m.ops.gv).length===5,'R55-01 reseq: 같은 문서 기준(F0)이 없으면 내용이 같아도 별개(이전 동작 — 따로 등록한 판매 보존)');}
console.log(F?'FAIL '+F:'ALL PASS');process.exit(F?1:0);
