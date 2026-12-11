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
console.log(F?'FAIL '+F:'ALL PASS');process.exit(F?1:0);
