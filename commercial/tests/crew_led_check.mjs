// 3.207.0 형평성 장부 엔진 시험(서버 없이): 두 달 이어 편성 — 예전 기준 · 장부 · 장부 + 미배정 해소 · 교환. 규정 위반 0 · 겹침 0 · 정원 초과 0 · 편차 축소. 실행: node tests/crew_led_check.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const SRCD=path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),'src')+'/';for(const f of ['crew_rules.js','crew_auto.js'])(0,eval)(fs.readFileSync(SRCD+f,'utf8'));
const ctx={console,Intl,Date,Math,JSON,localStorage:{getItem(){return null},setItem(){}},navigator:{userAgent:'node'},location:{protocol:'https:'},document:{},setTimeout,clearTimeout};ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);
for(const f of ['data.js','data_iata.js','core.js'])vm.runInContext(fs.readFileSync(SRCD+f,'utf8'),ctx,{filename:f});
const H=3600e3,D=864e5,MUL=0.92,LD=CREWR.LED;
const BC=vm.runInContext(`(()=>{DB=defaultDB();const a=dnum('2027-01-01')*1440,b=dnum('2027-04-08')*1440;const L=genLegs(a-9*1440,b);return {legs:L.map(l=>({k:l.id,fn:l.fn,from:l.from,to:l.to,dep:l.dep*60000,arr:l.arr*60000,ty:l.ty,kind:l.kind,cnl:l.cnl?1:0,seats:seatsOf(l),dom:isKR(l.from)&&isKR(l.to)?1:0})),tz:Object.fromEntries(Object.keys(DB.stn).map(c=>[c,sOff(c,a)/60]))};})()`,ctx),tz=BC.tz;
const M=[0,1,2,3].map(m=>Date.UTC(2027,m,1)-9*H),hol=new Set(['2027-01-01','2027-02-06','2027-02-07','2027-02-08','2027-02-09','2027-03-01']);
const TY={NB:['B738','B38M'],A330:['A332','A333','A339'],B777:['B77W']};
const months=[0,1].map(m=>{const from=M[m],to=M[m+1],legs=BC.legs.filter(l=>l.dep>=from-9*D&&l.dep<to+8*D),R=CREWA.pairGen(legs,{},{from,to,tz}).filter(r=>r.s>=from&&r.s<to&&!r.bad&&!r.chk);return {from,to,R:R.concat(CREWA.standbyGen(R,{},{from,to}))};});
const crew=[];let n=0;for(const g of CREWA.sizing(months[0].R.filter(r=>r.kind!=='hsb'),{},{from:M[0],to:M[1]}))for(let i=0;i<Math.ceil(g.need*MUL);i++)crew.push({uid:'u'+(++n),job:g.job,rank:g.pos,base:g.base,types:g.job==='fc'?TY[g.fleet]:[],on:1});
const grp=LD.grp(CREWA.DEF.bases),byB=Object.fromEntries(crew.map(c=>[c.uid,c]));
function run(mode){const busy={},V={};crew.forEach(c=>{busy[c.uid]=[];});const mine={};crew.forEach(c=>mine[c.uid]=[]);let open=0,ms=0,sw=0,ill=0,fx=0,ov=0,dup=0,drift=0;
  for(const x of months){const inp={rots:x.R,crew,from:x.from,to:x.to,busy};
    if(mode){const v={};for(const c of crew)v[c.uid]=LD.sum(mine[c.uid].filter(d=>d.s<x.from),{tz:9,hol,grp,base:grp(c.base)});inp.led={v,av:{},hol};}
    else {const h={};for(const c of crew)h[c.uid]={ft:mine[c.uid].reduce((s,d)=>s+d.ft,0),rk:{},sby:0};inp.hist=h;}
    const t=Date.now(),o=CREWA.roster(inp,{},{tz,noSwap:mode<2});ms+=Date.now()-t;open+=o.open.reduce((s,z)=>s+z.n,0);sw+=o.swaps||0;fx+=o.fixed||0;
    const RM=Object.fromEntries(x.R.map(r=>[r.code,r])),CN={},SE=new Set();for(const a of o.asg){const k=a.rot+'|'+a.pos;CN[k]=(CN[k]||0)+1;if(SE.has(a.rot+a.uid))dup++;SE.add(a.rot+a.uid);}for(const k in CN){const [c,p]=k.split('|');if(CN[k]>(RM[c].need[p]||0))ov++;}for(const r of x.R)for(const p in r.need)if((CN[r.code+'|'+p]||0)+o.open.filter(z=>z.rot===r.code&&z.pos===p).reduce((s,z)=>s+z.n,0)!==r.need[p])ov++;
    for(const a of o.asg){const r=RM[a.rot];(a.didx||r.duties.map((_,i)=>i)).forEach(i=>{const d=r.duties[i];busy[a.uid].push({id:r.code+'#'+i,kind:d.kind,s:d.s,e:d.e,legs:d.legs,comp:d.comp,restCls:d.restCls,ccExtra:d.ccExtra,acType:d.acType});mine[a.uid].push({kind:d.kind,s:d.s,e:d.e,ft:d.kind==='flt'?d.ft||0:0,f:d.legs.length?d.legs[0].from:'',t:d.legs.length?d.legs[d.legs.length-1].to:''});});}
    for(const c of crew){busy[c.uid].sort((a,b)=>a.s-b.s);mine[c.uid].sort((a,b)=>a.s-b.s);for(let i=1;i<busy[c.uid].length;i++)if(busy[c.uid][i].s<busy[c.uid][i-1].e)dup++;if(mode)LD.sum(mine[c.uid],{tz:9,hol,grp,base:grp(c.base)}).forEach((v,i)=>{if(Math.abs(v-o.led[c.uid][i])>(i===3?3:1e-6))drift++;});}}
  const rules=CREWR.config({});for(const c of crew)if(CREWR.checkPerson({id:c.uid,role:c.job,base:c.base,quals:[]},busy[c.uid],rules,{tz,known:M[0]-40*D}).findings.some(f=>f.sev==='v'))ill++;
  const P=crew.map(c=>({uid:c.uid,g:LD.key(c,grp),v:LD.sum(mine[c.uid],{tz:9,hol,grp,base:grp(c.base)}),av:1}));LD.rank(P);
  const ix=P.map(p=>p.idx).sort((a,b)=>a-b),q=f=>ix[Math.floor((ix.length-1)*f)],sd=Math.sqrt(ix.reduce((s,x)=>s+(x-100)**2,0)/ix.length);
  /* 항목마다: 그룹 평균 대비 표준편차(%)의 인원 가중 평균, 최댓값 ÷ 평균 */
  const it=LD.K.map((k,i)=>{const G={};P.forEach(p=>(G[p.g]=G[p.g]||[]).push(p.v[i]));let a=0,b=0,m=0;for(const L of Object.values(G)){const av=L.reduce((s,x)=>s+x,0)/L.length;if(!av||L.length<3)continue;const s=Math.sqrt(L.reduce((t,x)=>t+(x-av)**2,0)/L.length);a+=s/av*L.length;b+=L.length;m=Math.max(m,Math.max(...L)/av);}return k+' sd '+(a/b*100).toFixed(1)+'% max×'+m.toFixed(2);});
  const sdOf=i=>+it[i].match(/sd ([\d.]+)/)[1];console.log(['예전 기준','장부','장부+교환'][mode].padEnd(8),`미배정 ${open} · 위반 ${ill} · ${ms}ms · 교환 ${sw} · 미배정 해소 ${fx}`,`지수 ${ix[0]} / ${q(.1)} / ${q(.5)} / ${q(.9)} / ${ix[ix.length-1]} sd ${sd.toFixed(1)}`);console.log('   ',it.join(' · '));return {open,ill,sd,mx:ix[ix.length-1],ov,dup,drift,sw,fx,wk:sdOf(1),lay:sdOf(3)};}
let OKN=0;const BAD=[],ck=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(c?'':' '+JSON.stringify(x)));c?OKN++:BAD.push(m);};
console.log('인원',crew.length,'로테이션',months.map(m=>m.R.length));const [A,B,C]=[0,1,2].map(run);
ck([A,B,C].every(r=>!r.ill&&!r.ov&&!r.dup),'세 방식 모두: 규정 위반 0 · 근무 겹침 0 · 정원과 미배정 합계 일치',[A,B,C]);
ck(C.open<=B.open&&C.open<=A.open,`미배정이 늘지 않음(예전 ${A.open} · 장부 ${B.open} · 개선 후 ${C.open})`);
ck(B.sd<A.sd*0.75&&C.sd<=B.sd,`지수 편차 축소(예전 ${A.sd.toFixed(1)} → 장부 ${B.sd.toFixed(1)} → 교환 ${C.sd.toFixed(1)})`);
ck(C.mx<=A.mx&&C.wk<A.wk&&C.lay<A.lay,'가장 부담이 큰 승무원 · 주말과 공휴일 · 해외 체류의 편차도 예전보다 작음',[A,C]);
ck(C.sw>0&&!C.drift,'교환을 여러 번 거친 누적 값 = 결과를 처음부터 다시 집계한 값(승무시간 · 휴일 근무일 · 야간 횟수는 같고, 해외 체류는 편도 로테이션이 이어진 경우만 차이)',[C.sw,C.drift]);
/* 미배정 해소: 혼자만 자격이 있는 승무원이 다른 근무에 묶인 경우 */
{const d0=M[0],mk=(code,fleet,day)=>({code,kind:'flt',base:'SEL',fleet,rk:code,cat:'sh',s:d0+day*D+9*H,e:d0+day*D+15*H,ft:3,days:1,need:{CAP:1},duties:[{code:code+'-1',kind:'flt',s:d0+day*D+9*H,e:d0+day*D+15*H,ft:3,comp:'C1F1',restCls:0,ccExtra:0,acType:fleet==='NB'?'B738':'A333',legs:[{from:'ICN',to:'NRT',dep:d0+day*D+10*H,arr:d0+day*D+11.5*H},{from:'NRT',to:'ICN',dep:d0+day*D+12.5*H,arr:d0+day*D+14*H}]}]});
 const P=[{uid:'both',job:'fc',rank:'CAP',base:'ICN',types:['B738','A333'],on:1},{uid:'nb',job:'fc',rank:'CAP',base:'ICN',types:['B738'],on:1}],L0=mk('AAA','NB',3),L1=mk('BBB','A330',3),L=x=>Object.assign({},x,{left:{[x.code+'-1']:{CAP:1}}});
 for(const [n,W] of [['',x=>x],['(근무별 빈 자리 지정)',L]]){const go=noSwap=>CREWA.roster({rots:[W(mk('AAA','NB',3)),W(mk('BBB','A330',3))],crew:P,busy:{},from:M[0],to:M[1],led:{v:{both:[0,0,0,0],nb:[40,4,4,4]},av:{},hol}},{},{tz,noSwap}),a=go(1),b=go(0);ck(a.open.length===1&&b.open.length===0&&b.fixed===1&&b.asg.find(z=>z.rot==='BBB').uid==='both'&&b.asg.find(z=>z.rot==='AAA').uid==='nb','미배정 해소'+n+': 두 기종 자격자를 옮기고 그 근무는 다른 승무원이 맡음',[a.asg,a.open,b.asg,b.open]);}}
/* GPT PR 20: ① 근무마다 빈 자리가 다른 로테이션은 맡은 근무만 장부에 더함 ② 같은 휴일에 대기와 비행이 있으면 하루로 셈 · 대기 호출이면 대기 몫을 뺌 */
{const day=n=>M[0]+n*D,du=(c,n,a,b,ft)=>({code:c,kind:'flt',s:day(n)+a*H,e:day(n)+b*H,ft,comp:'C1F1',restCls:0,ccExtra:0,acType:'B738',legs:[{from:'ICN',to:'NRT',dep:day(n)+(a+1)*H,arr:day(n)+(a+1+ft/2)*H},{from:'NRT',to:'ICN',dep:day(n)+(b-.5-ft/2)*H,arr:day(n)+(b-.5)*H}]}),P=[{uid:'a',job:'fc',rank:'CAP',base:'ICN',types:['B738'],on:1}],hsb=(n,a,b)=>({id:'S1',kind:'hsb',s:day(n)+a*H,e:day(n)+b*H,legs:[]}),led={v:{},av:{},hol};
 const two={code:'TWO',kind:'flt',base:'SEL',fleet:'NB',rk:'x',cat:'sh',s:day(4)+9*H,e:day(6)+15*H,ft:6,days:3,need:{CAP:1},duties:[du('T1',4,9,15,3),du('T2',6,9,15,3)],left:{T1:{CAP:0},T2:{CAP:1}}};
 const o=CREWA.roster({rots:[two],crew:P,busy:{},from:M[0],to:M[1],led},{},{tz});ck(o.asg.length===1&&o.led.a[0]===3,'나눠 배정한 근무: 맡은 3시간만 누적',[o.asg,o.led.a]);
 /* 1/9(토) */const one=(x,cal)=>CREWA.roster({rots:[Object.assign({code:'ONE',kind:'flt',base:'SEL',fleet:'NB',rk:'x',cat:'sh',ft:3,days:1,need:{CAP:1}},x)],crew:P,busy:{a:[hsb(8,4,8)]},from:M[0],to:M[1],led},{},{tz,callout:cal});
 const f=du('O1',8,14,20,3),q=one({s:f.s,e:f.e,duties:[f]});ck(q.asg.length===1&&q.led.a[1]===1,'같은 토요일의 대기와 비행은 휴일 근무 1일',[q.open,q.led.a]);
 const g=du('O2',8,6,12,3),w=one({s:g.s,e:g.e,duties:[g]},1);ck(w.asg.length===1&&w.asg[0].sby&&w.led.a[1]===1,'대기 호출: 대기 몫을 빼고 비행 1일',[w.asg,w.open,w.led.a]);}
console.log(`\n== crew_led_check: ${OKN} ok / ${BAD.length} FAIL`,BAD);process.exit(BAD.length?1:0);
