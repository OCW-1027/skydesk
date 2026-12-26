/* ═════════ 3.35.0: AOG 대응안 — 기재 한 대가 일정 기간 운항 불가일 때 3안(다른 기재 투입 · 복귀 후 지연 운항 · 결항)을 계산해 비교하고, 선택한 안을 바차트에 그려 봄(되돌리기 가능) ═════════
   대상 편: 그 기재의 결항이 아닌 편 중 출발이 [시작, 복귀) 안인 편 + 복귀 뒤 그 기재가 머문 공항에서 출발하는 편이 나올 때까지의 이어지는 편(위치가 맞지 않는 편)
   계산 범위: 바차트 표시 기간 안의 편(legs) */
const AOG={tid:'',s:0,e:0,maxDl:360,res:null,blk:null};
function aogTargets(tid,s,e){const t=tailById(tid);if(!t)return {t:null,st:'',xs:[],after:[]};
  const all=legs.filter(l=>l.tail===tid&&!l.cnl).sort((a,b)=>a.dep-b.dep),prev=all.filter(l=>l.dep<s).pop(),first=all.find(l=>l.dep>=s&&l.dep<e);
  const st=prev?prev.to:first?first.from:t.base;   // 멈춘 공항 = 시작 전 마지막 도착지(없으면 첫 대상 편 출발지 · 베이스)
  const xs=[];let i=all.findIndex(l=>l.dep>=s);if(i<0)return {t,st,xs,after:[]};
  for(;i<all.length;i++){const l=all[i];if(l.dep<e){xs.push(l);continue;}if(l.from===st)break;xs.push(l);}
  return {t,st,xs,after:all.slice(i)};}
function aogTyOk(x,l){return typeMatch(x,l.ty)||(ALT[l.ty]||[]).indexOf(x.type)>=0;}   // 같은 기종 또는 그 편의 대체 기종
function aogPax(l){const r=salesRec(l);return {b:r&&r.b!=null?r.b:0,j:r&&r.j!=null?r.j:0,w:r&&r.w!=null?r.w:0,rev:r&&r.rev!=null?r.rev:null,smp:!!(r&&r.smp)};}
/* 투입 기재에 탈 때 좌석 부족(총) · 상위 클래스 부족(다운그레이드: 비즈니스 + 프리미엄 이코노미, 클래스 점검을 켰을 때) — 3.35.2 */
function aogFit(x,l){const p=aogPax(l),cab=x.cab||[0,0,0],cb=DB.cfg.cabin&&DB.cfg.cabin.on;return {short:Math.max(0,p.b-x.seats),dg:cb?Math.max(0,p.j-(cab[0]||0))+Math.max(0,p.w-(cab[1]||0)):0};}
/* ① 다른 기재 투입: 같은 기종(없으면 대체 기종) 중 앞뒤 공항이 맞고 최소 지상시간 · 블록을 지키는 기재
   점수(3.35.2): 예비(STBY) 블록 걸침 > 예약이 좌석 안(총) > 상위 클래스도 좌석 안 > 앞 편과 간격이 짧을수록
   편 하나로 못 넣으면 출발지로 돌아오는 편까지 묶어(회전) 한 기재에 한 번에 넣어 봄 — 같은 공항에서 쉬는 기재 */
function aogSwap(T,tid,s,e){const by={};DB.tails.forEach(x=>{if(x.id!==tid)by[x.id]=legs.filter(l=>l.tail===x.id&&!l.cnl).sort((a,b)=>a.dep-b.dep);});
  const stby=(x,C)=>DB.blocks.some(b=>b.tail===x&&b.kind==='STBY'&&C[0].dep<b.e&&C[C.length-1].arr>b.s);
  // 묶음 C(이어지는 편들)를 기재 x에 넣을 수 있으면 점수, 아니면 null
  const fitC=(x,C)=>{const f=C[0],z=C[C.length-1];for(const l of C)if(!tailAvail(x,l)||blockHit(x.id,l))return null;for(let k=0;k+1<C.length;k++)if(C[k].to!==C[k+1].from||C[k].arr+minTurn(C[k],C[k+1],x)>C[k+1].dep)return null;
    const arr=by[x.id];let i=arr.length;while(i>0&&arr[i-1].dep>f.dep)i--;const p=arr[i-1],nx=arr[i];
    if(p&&(p.to!==f.from||p.arr+minTurn(p,f,x)>f.dep))return null;if(nx&&(nx.dep<z.arr||nx.from!==z.to||z.arr+minTurn(z,nx,x)>nx.dep))return null;if(!p&&x.base!==f.from)return null;
    let sh=0,dg=0;for(const l of C){const q=aogFit(x,l);sh+=q.short;dg+=q.dg;}
    return (stby(x.id,C)?2e9:0)+(sh?0:1e7)+(dg?0:5e6)+(p?1e6-(f.dep-p.arr):5e5);};
  const pick=C=>{let best=null,bs=-1e18;const scan=ok=>{for(const x of DB.tails){if(x.id===tid||!ok(x))continue;const sc=fitC(x,C);if(sc!=null&&sc>bs){bs=sc;best=x;}}};
    scan(x=>C.every(l=>typeMatch(x,l.ty)));if(!best)scan(x=>C.every(l=>aogTyOk(x,l)));return best;};   // 3.35.4(S25-02): 묶음의 모든 편이 같은 기종(우선) 또는 그 편의 대체 기종일 때만
  const put=(x,C,rot)=>{const arr=by[x.id];for(const l of C){let i=arr.length;while(i>0&&arr[i-1].dep>l.dep)i--;arr.splice(i,0,l);out.push(Object.assign({l,act:'swap',to:x.id,stby:stby(x.id,[l]),rot:rot?1:0},aogFit(x,l)));}};
  const out=[],xs=T.xs;
  for(let i=0;i<xs.length;i++){const l=xs[i];let x=pick([l]);if(x){put(x,[l],0);continue;}
    // 회전 묶음: l부터 이어지는 대상 편 중 l의 출발지로 돌아오는 편까지
    let j=-1;for(let k=i+1;k<xs.length;k++){if(xs[k-1].to!==xs[k].from)break;if(xs[k].to===l.from){j=k;break;}}
    if(j>i){const C=xs.slice(i,j+1);x=pick(C);if(x){put(x,C,1);i=j;continue;}}
    out.push({l,act:'cnl'});}
  return out;}
/* ② 복귀 후 지연 운항: 대상 편 순서대로 복귀 시각 · 최소 지상시간 뒤로 미룸. 지연이 없어질 때까지 뒤 편도 이어서
   3.35.2: 커퓨 점검을 켰을 때 미룬 출발 · 도착이 커퓨에 걸리면(원래 시각은 아니면) 그 편부터 기재가 그 공항(그 편 출발지)으로 돌아오는 편 앞까지 결항(why:'curfew') */
function aogDelay(T,s,e){const t=T.t,seq=T.xs.concat(T.after),out=[],cf=DB.cfg.curfew&&DB.cfg.curfew.on;let prev=null,hold=null,cut=0;
  for(let k=0;k<seq.length;k++){const l=seq[k];
    if(hold){if(l.from!==hold){out.push({l,act:'cnl',why:'curfew'});if(k===seq.length-1)cut=1;continue;}hold=null;}
    const need=prev?prev.arr2+minTurn(prev.l,l,t):e,dep2=Math.max(l.dep,need),d=dep2-l.dep;if(k>=T.xs.length&&!d)break;
    if(cf&&d&&((inCurfew(l.from,dep2)&&!inCurfew(l.from,l.dep))||(inCurfew(l.to,l.arr+d)&&!inCurfew(l.to,l.arr)))){out.push({l,act:'cnl',why:'curfew'});hold=l.from;if(k===seq.length-1)cut=1;continue;}
    // 3.35.4(S25-01 조정): 원래 계획 시각부터 커퓨인 편(점검에 이미 오류)은 새로 결항으로 처리하지 않고 「원래 계획도 커퓨」로 표시 — 미룬 시각도 커퓨인지 같이 보여 줌
    const cfPre=cf&&d&&((inCurfew(l.from,dep2)&&inCurfew(l.from,l.dep))||(inCurfew(l.to,l.arr+d)&&inCurfew(l.to,l.arr)))?1:0;
    out.push({l,act:d?'dly':'keep',d,cfPre});prev={l,arr2:l.arr+d};if(k===seq.length-1&&d)cut=1;}
  // 출발지가 멈춘 공항이 아닌 첫 대상 편이 있으면 그 기재가 그 공항에 없으므로 지연만으로는 운항 불가 — 처음부터 위치가 맞는 경우만 지연안 성립
  const ok=!T.xs.length||T.xs[0].from===T.st,rows=out.filter(x=>x.act!=='keep');if(rows.some(x=>x.act==='dly'&&x.l.dep+x.d>=we))cut=1;return {out:rows,ok,cut};}
function aogCnl(T){return T.xs.map(l=>({l,act:'cnl'}));}
function aogSum(rows){let n=0,c=0,cb=0,cc=0,cp=0,dly=0,mx=0,db=0,sw=0,short=0,dg=0,rot=0,rev=0,revN=0,smp=0;for(const x of rows){n++;const p=aogPax(x.l);if(p.smp)smp=1;
    if(x.act==='cnl'){c++;cb+=p.b;if(x.why==='curfew')cc++;if(p.rev!=null){rev+=p.rev;revN++;}}else if(x.act==='dly'){dly+=x.d;if(x.cfPre)cp++;mx=Math.max(mx,x.d);if(x.d>=otpMin())db+=p.b;}else if(x.act==='swap'){sw++;short+=x.short;dg+=x.dg||0;if(x.rot)rot++;}}
  return {n,c,cb,cc,cp,dly,mx,db,sw,short,dg,rot,rev:revN?rev:null,smp,pax:cb+db+short+dg};}
function aogCalc(tid,s,e){const fly=legs.find(l=>l.tail===tid&&!l.cnl&&l.dep<s&&l.arr>s),s0=s;if(fly){s=fly.arr;if(e<=s)e=s+60;}   // 비행 중에 시작하면 그 편 도착부터 운항 불가(그 편은 그대로)
  const T=aogTargets(tid,s,e),sw=aogSwap(T,tid,s,e),dl=aogDelay(T,s,e),cn=aogCnl(T);
  const P=[{k:'swap',name:'다른 기재 투입',rows:sw},{k:'dly',name:'복귀 후 지연 운항',rows:dl.out,ok:dl.ok},{k:'cnl',name:'결항',rows:cn}];
  P.forEach(p=>{p.sum=aogSum(p.rows);if(p.ok===undefined)p.ok=p.k!=='swap'||p.sum.sw>0;if(p.k==='dly'&&p.sum.mx>AOG.maxDl)p.over=1;});
  // 추천: 성립하는 안 중 결항 승객 → 영향 승객 → 지연 합계가 적은 순
  const cand=P.filter(p=>p.ok&&T.xs.length&&!p.over).sort((a,b)=>a.sum.cb-b.sum.cb||a.sum.pax-b.sum.pax||a.sum.dly-b.sum.dly);if(cand.length)cand[0].rec=1;
  // 3.35.2: 표시 기간 끝에서 계산이 끊긴 경우 — 복귀가 기간 뒤 · 대상 사슬이 멈춘 공항으로 돌아오지 못하고 기간 끝에서 끝남 · 지연(또는 커퓨 결항)이 기간 끝 편까지 남음
  const lastX=T.xs[T.xs.length-1],cut=!!(e>we||(lastX&&!T.after.length&&lastX.to!==T.st)||dl.cut);
  return {T,P,tid,s,e,s0,fly:fly||null,cut};}
/* 바차트에 그려 보기 — 한 번의 되돌리기 단위. AOG 블록이 없으면 함께 추가 */
function aogApply(k){const R=AOG.res;if(!R)return 0;const p=R.P.find(x=>x.k===k);if(!p||!p.ok)return 0;if(lvView()){saveMsg('「실시간으로 보기」에서는 계획을 변경할 수 없습니다. 바차트 위 「실시간」을 「표시」로 변경한 뒤 그려 보세요.',true);return 0;}
  begin();const ob=AOG.blk&&DB.blocks.find(b=>b.id===AOG.blk);if(ob&&ob.tail===R.tid&&R.s0!==R.s&&ob.s===R.s0){ob.s=R.s;if(ob.e<R.e)ob.e=R.e;}   // 3.35.2: 블록에서 열고 비행 중 보정을 했으면 그 블록 시작도 도착 시각으로(되돌리기 한 번에 복원)
  if(!DB.blocks.some(b=>b.tail===R.tid&&b.kind==='AOG'&&b.s<=R.s&&b.e>=R.e)){const id='B'+(seqNext());DB.blocks.push({id,tail:R.tid,s:R.s,e:R.e,kind:'AOG',label:'AOG'});}
  let n=0;for(const x of p.rows){const l=x.l,dt0=l.dep-l.dep0;if(x.act==='swap'){setI(l.id,{t:x.to});n++;}else if(x.act==='cnl'){setI(l.id,{c:1});n++;}else if(x.act==='dly'){setI(l.id,{dt:dt0+x.d});n++;}}
  end();dirty();refresh();return n;}
/* ── 화면 ── */
function openAog(o){o=o||{};const now=Math.floor(Date.now()/60000);AOG.tid=o.tid||AOG.tid||(DB.tails[0]&&DB.tails[0].id)||'';AOG.s=o.s!=null?o.s:Math.max(ws,Math.ceil(now/60)*60);AOG.e=o.e!=null?o.e:AOG.s+24*60;AOG.blk=o.blk||null;$('aogDlg').hidden=false;aogRender();}
function closeAog(){$('aogDlg').hidden=true;AOG.res=null;}
function aogRender(){const box=$('aogBox');if(!box)return;const R=AOG.res=aogCalc(AOG.tid,AOG.s,AOG.e),T=R.T,d=new Date(AOG.s*60000),ymd=d.toISOString().slice(0,10),tm=pad(d.getUTCHours())+':'+pad(d.getUTCMinutes()),hrs=Math.floor((AOG.e-AOG.s)/60)+':'+pad((AOG.e-AOG.s)%60);
  const ck=(st,t)=>{const x=hm(t,sOff(st,t));return x.slice(0,2)+':'+x.slice(2);},dd=t=>{const x=new Date(t*60000);return pad(x.getUTCMonth()+1)+'-'+pad(x.getUTCDate());},mm=m=>{const h=Math.floor(m/60),i=m%60;return h?h+'시간'+(i?' '+i+'분':''):i+'분';};
  const rv=v=>!canRev()?'권한 없음':v==null?'–':'−'+(v/1e8>=0.1?(v/1e8).toFixed(1)+'억':Math.round(v/1e4).toLocaleString()+'만')+'원';
  const H=['대응안','처리','결항','지연','영향 승객','매출 영향(결항분)',''];
  const tr=p=>{const S=p.sum,proc=p.k==='swap'?(S.sw?`투입 ${S.sw}편${S.rot?` (회전 묶음 ${S.rot}편 포함)`:''}${S.c?` · 투입 기재 없음 ${S.c}편 결항`:''}`:'투입 가능한 기재 없음'):p.k==='dly'?(p.ok?`지연 ${S.n-S.c}편${S.cc?` · <b class="neg">커퓨 결항 ${S.cc}편</b>`:''}${S.cp?` · <b class="neg">원래 계획도 커퓨 ${S.cp}편</b>`:''}`:'성립 안 함'):`결항 ${S.c}편`;
    const st=!T.xs.length?'':!p.ok?'<span class="aogst no">불가</span>':p.over?'<span class="aogst wt">지연 과다</span>':p.rec?'<span class="aogst ok">추천</span>':'';
    return `<tr class="${p.rec?'rec':''}"><td data-th="${H[0]}"><span><b>${p.name}</b> ${st}</span></td><td data-th="${H[1]}"><span>${proc}</span></td><td data-th="${H[2]}"><span>${S.c?S.c+'편 · '+S.cb.toLocaleString()+'명':'없음'}</span></td><td data-th="${H[3]}"><span>${S.dly?'합계 '+mm(S.dly)+' · 최대 '+mm(S.mx):'없음'}</span></td><td data-th="${H[4]}"><span>${S.pax.toLocaleString()}명${S.short||S.dg?` <small>(${[S.short?'좌석 부족 '+S.short:'',S.dg?'다운그레이드 '+S.dg:''].filter(Boolean).join(' · ')})</small>`:''}</span></td><td data-th="${H[5]}"><span>${S.c?rv(S.rev):'없음'}</span></td><td data-th="${H[6]}"><span>${p.ok&&T.xs.length?`<button class="btn sm${p.rec?' pri':''}" data-aogap="${p.k}">바차트에 그려 보기</button>`:''}</span></td></tr>`;};
  const det=p=>p.rows.length?`<details class="aogdet"${p.rec?' open':''}><summary>${p.name} — 편별 처리 ${p.rows.length}편</summary><table class="aogT sm"><thead><tr><th>날짜</th><th>편명</th><th>구간</th><th>출발(현지)</th><th>예약</th><th>처리</th></tr></thead><tbody>${p.rows.map(x=>{const l=x.l,pp=aogPax(l),tt=x.to&&tailById(x.to);
      return `<tr><td data-th="날짜"><span>${l.date.slice(5)}</span></td><td data-th="편명"><span><b>${esc(l.fn)}</b></span></td><td data-th="구간"><span>${l.from}–${l.to}</span></td><td data-th="출발(현지)"><span>${ck(l.from,l.dep)}</span></td><td data-th="예약"><span>${pp.b}명</span></td><td data-th="처리"><span>${x.act==='swap'?`투입 ${esc(x.to)}${tt?' '+tt.seats+'석':''}${x.stby?' (예비기)':''}${x.rot?' · 회전 묶음':''}${x.short?` · <b class="neg">좌석 부족 ${x.short}명</b>`:''}${x.dg?` · <b class="neg">다운그레이드 ${x.dg}명</b>`:''}`:x.act==='dly'?`지연 +${mm(x.d)} → ${ck(l.from,l.dep+x.d)}${x.cfPre?' · <b class="neg">원래 계획도 커퓨(미룬 시각도 커퓨)</b>':''}`:x.why==='curfew'?'<b class="neg">결항(커퓨)</b>':'<b class="neg">결항</b>'}</span></td></tr>`;}).join('')}</tbody></table></details>`:'';
  const tl=DB.tails.map(x=>`<option value="${esc(x.id)}"${x.id===AOG.tid?' selected':''}>${esc(x.id)} · ${TYPES[x.type].code}</option>`).join('');
  box.innerHTML=`<div class="ghead"><b>AOG 대응안${T.t?' — '+esc(T.t.id)+' '+TYPES[T.t.type].name:''}</b><button class="btn pri" id="aogClose">닫기</button></div>
    <div class="fields"><label class="fld"><span>기재</span><select id="aogTail">${tl}</select></label><label class="fld"><span>운항 불가 시작일(UTC)</span><input type="date" id="aogDay" value="${ymd}"></label><label class="fld"><span>시각(UTC)</span><input type="text" class="tm" id="aogTm" value="${tm}" maxlength="5" inputmode="numeric" style="width:76px"></label><label class="fld"><span>복귀까지(시간:분)</span><input type="text" id="aogHrs" value="${hrs}" maxlength="6" inputmode="numeric" placeholder="8:00" style="width:84px"></label><label class="fld"><span>지연 한도(시간)</span><input type="number" id="aogMax" value="${AOG.maxDl/60}" min="1" max="48" style="width:80px"></label><button class="btn" id="aogRun">다시 계산</button></div>
    <div class="msg neg" id="aogErr" hidden></div>
    ${R.fly?`<div class="msg"><b>${esc(R.fly.fn)} ${R.fly.from}–${R.fly.to}</b>이 시작 시각에 비행 중이라 운항 불가 시작을 도착 시각 ${dd(R.s)} ${pad(new Date(R.s*60000).getUTCHours())}:${pad(new Date(R.s*60000).getUTCMinutes())}Z로 맞췄습니다(그 편은 그대로 운항).</div>`:''}
    <div class="msg">${T.t?`멈춘 공항 <b>${T.st}</b> · 복귀 ${dd(R.e)} ${pad(new Date(R.e*60000).getUTCHours())}:${pad(new Date(R.e*60000).getUTCMinutes())}Z · 대상 편 <b>${T.xs.length}편</b>(운항 불가 기간 출발 편 + 기재 위치가 맞지 않는 이어지는 편)`:'기재를 선택하세요.'}${R.cut?' · <b class="neg">'+(R.e>we?'복귀 시각이 바차트 표시 기간 뒤입니다.':'표시 기간 끝에서 계산이 끊겼습니다(기재가 멈춘 공항으로 돌아오지 않았거나 지연 · 커퓨 결항이 기간 끝 편까지 이어짐).')+' 기간 뒤 편은 계산에 없습니다 — 바차트 표시 기간을 늘려 다시 계산하세요.</b>':''}</div>
    ${T.xs.length?`<table class="aogT"><thead><tr>${H.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${R.P.map(tr).join('')}</tbody></table>${R.P.map(det).join('')}`:'<p class="msg">이 기간에 출발하는 편이 없습니다.</p>'}
    <div class="msg aognote">추천 기준: 성립하는 안 중 결항 승객 → 영향 승객(결항 + ${otpMin()}분 이상 지연 + 좌석 부족 + 다운그레이드) → 지연 합계가 적은 안. 지연이 한도를 넘는 안은 추천하지 않습니다. 「다른 기재 투입」은 앞뒤 공항 · 최소 지상시간 · 정비 블록을 지키는 같은 기종(없으면 대체 기종) 기재만 쓰며, 예비(STBY) 블록이 걸친 기재 → 예약이 좌석 안인 기재 → 상위 클래스도 좌석 안인 기재 순으로 선택합니다. 편 하나로 넣을 기재가 없으면 출발지로 돌아오는 편까지 묶어(회전) 한 기재에 넣어 봅니다. 「복귀 후 지연 운항」에서 미뤄서 새로 커퓨에 들어가는 출발 · 도착이 있는 편은 그 편부터 기재가 그 공항으로 돌아오는 편 앞까지 결항(커퓨)으로 집계합니다. 같은 공항에서 원래 계획 시각과 미룬 시각이 모두 커퓨인 편은 결항으로 처리하지 않고 「원래 계획도 커퓨」로 표시합니다. 매출 영향은 결항 편의 예약 매출(대체편 수용 전)입니다. 「바차트에 그려 보기」는 AOG 블록과 함께 한 번에 그려지며 「되돌리기」로 취소할 수 있습니다(이 기기에만 저장).${R.P.some(p=>p.sum.smp)?' <b class="neg">※ 예약 미입력 편은 예시값으로 계산했습니다.</b>':''}</div>`;
  const rerun=()=>{const tmv=/^(\d{1,2}):?(\d{2})$/.exec($('aogTm').value.trim()),day=$('aogDay').value,hv=$('aogHrs').value.trim(),hm2=/^(\d{1,3}):(\d{2})$/.exec(hv),hn=/^\d+(\.\d+)?$/.test(hv)?Math.round(+hv*60):null,dur=hm2?(+hm2[2]<=59?(+hm2[1])*60+(+hm2[2]):null):hn,mx=+$('aogMax').value;   // 3.37.0(S26-01): 복귀까지 = 시간:분(분 단위 그대로), 숫자만 쓰면 시간
    // 3.35.4(S25-03): 시 0~23 · 분 0~59 · 날짜 · 복귀 1~720시간 · 지연 한도 1~48시간을 확인 — 틀리면 칸을 빨갛게, 안내를 띄우고 직전 결과는 두되 그려 보기를 막음
    const bad=[];if(!tmv||+tmv[1]>23||+tmv[2]>59)bad.push(['aogTm','시각은 00:00 ~ 23:59로 입력해 주세요']);if(!day)bad.push(['aogDay','날짜를 입력해 주세요']);if(!(dur>0&&dur<=43200))bad.push(['aogHrs','복귀까지는 0:01 ~ 720:00(시간:분)으로 입력해 주세요']);if(!(mx>=1&&mx<=48))bad.push(['aogMax','지연 한도는 1 ~ 48시간으로 입력해 주세요']);
    ['aogTm','aogDay','aogHrs','aogMax'].forEach(i=>$(i).classList.toggle('bad',bad.some(b=>b[0]===i)));
    if(bad.length){const er=$('aogErr');er.hidden=false;er.textContent='입력 확인: '+bad.map(b=>b[1]).join(' · ')+' — 수정할 때까지 아래 결과는 직전 입력 기준이며 「바차트에 그려 보기」를 할 수 없습니다.';box.querySelectorAll('[data-aogap]').forEach(b=>b.disabled=true);return;}AOG.tid=$('aogTail').value;AOG.s=dnum(day)*1440+Number(tmv[1])*60+Number(tmv[2]);AOG.e=AOG.s+dur;AOG.maxDl=Math.round(mx*60);aogRender();};
  $('aogClose').addEventListener('click',closeAog);$('aogRun').addEventListener('click',rerun);['aogTail','aogDay','aogHrs','aogMax'].forEach(i=>$(i).addEventListener('change',rerun));$('aogTm').addEventListener('change',rerun);
  box.querySelectorAll('[data-aogap]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.aogap,n=aogApply(k);if(n){closeAog();saveMsg(`AOG 대응안을 바차트에 그렸습니다(${n}편). 「되돌리기」로 취소할 수 있습니다.`);}}));}
function aogInit(){const d=$('aogDlg');if(!d)return;d.addEventListener('click',e=>{if(e.target===d)closeAog();});const b=$('aogBtn');if(b)b.addEventListener('click',()=>{const t=sel&&sel.kind==='tail'?sel.id:sel&&sel.kind==='leg'?(legById(sel.id)||{}).tail:'';openAog(t&&tailById(t)?{tid:t}:{});});}
