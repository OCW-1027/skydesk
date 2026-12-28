/* ══════════ 3.198.0 A6 — 예약 기록(DB.sales)을 서버에서 함께 사용 ══════════
   자료가 가장 많아 다른 기록과 다르게 다룸.
   ① 서버 한 행 = 출발월|편명|출발지 × 기준일(그 달의 편을 함께). 화면 자료는 지금처럼 편 × 기준일.
   ② 확정본은 내용 대신 짧은 지문만 달마다 보관(BKG.M: 달 → 행 → {판, 날짜별 지문}). 화면 자료의 지문과 다른 날짜가 곧 보낼 것.
   ③ 바뀐 행은 자료 쪽 연결점(SALEF.ed)으로 표시하고, 수정하기 전 값(base)을 적어 둠 → 다른 사람도 같은 편을 변경했으면 칸 단위로 합치고, 같은 칸을 다르게 변경했을 때만 그 칸을 선택.
   ④ 출발 월마다 받음: 지난달 ~ 6개월 뒤는 처음에, 그 밖의 달은 화면에서 볼 때. 받지 않은 달의 변경은 넘기고 목록에만 적음.
   ⑤ 화면 자료에서 그냥 없어진 기록은 삭제로 보지 않음(표시된 정리만 삭제). 오래된 기준일 정리는 하루에 한 화면만 맡음 */
const BKN=SALESF.filter(f=>!RVSF.includes(f)),BKG={M:new Map(),dr:new Map(),base:new Map(),cc:new Map(),want:new Set(),list:null,tm:new Set(),t0:0,hid:0,ow:'',thinD:'',kt:0,add:0};
const bkOn=()=>BCL.rk.has('bkg')||BCL.up.has('bkg'),bkSrv=()=>String(BCL.rkS||'').split(',').includes('bkg');
const bkP=rk=>rk.split('|'),bkFk=(p,dd)=>p[1]+'|'+p[0]+'-'+dd+'|'+p[2],bkMdN=ym=>new Date(Date.UTC(+ym.slice(0,4),+ym.slice(5,7),0)).getUTCDate();
const bkRk=(fk,sn)=>{const a=fk.split('|');return a[1].slice(0,7)+'|'+a[0]+'|'+a[2]+'|'+sn;};
const bkGet=(fk,sn)=>DB.sales[fk]&&DB.sales[fk][sn];
const bkF=(r,F)=>{const o={};for(const f of F)if(r&&typeof r[f]==='number'&&Number.isFinite(r[f]))o[f]=r[f];return o;};
const bkAll=r=>bkF(r,recMm()?SALESF:BKN);
/* 지문: 예약 칸 . 금액 칸(볼 수 없으면 빈 글자) */
function bkHs(t){let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return (4294967296*(2097151&b)+(a>>>0)).toString(36);}
const bkT=(r,F)=>{let t='';for(const f of F)if(typeof r[f]==='number'&&Number.isFinite(r[f]))t+=f+r[f]+',';return bkHs(t);};
const bkEnt=r=>bkT(r,BKN)+'.'+(recMm()?bkT(r,RVSF):'');
const bkMine=(r,e)=>recMw()?bkEnt(r)===e:bkT(r,BKN)===e.split('.')[0];   // 내가 저장할 수 있는 칸이 서버와 같은지
const bkHist=(h,n)=>n&&Array.isArray(h)&&h.length?h.slice(-n).map(e=>[+e[0]||0,String(e[1]||'').slice(0,200),e[2]&&typeof e[2]==='object'?e[2]:{}]):null;
/* 한 행 만들기 → 서버와 같으면 null. full = 보관용(권한과 상관없이 금액까지 · 비교 없이) */
function bkBuild(rk,full){const p=bkP(rk),[ym,fn,fr,sn]=p,m=BKG.M.get(ym),cur=m&&m.get(rk);if(!m&&!full)return null;let ch=!!full;const R=[];
  for(let i=1,n=bkMdN(ym);i<=n;i++){const dd=pad(i),r=bkGet(bkFk(p,dd),sn),e=cur&&cur.d[dd];if(!r){if(e!==undefined)ch=true;continue;}if(e===undefined||!ch&&!bkMine(r,e))ch=true;R.push([ym+'-'+dd,r]);}
  if(!ch||full&&!R.length)return null;const o={tb:'rec',kind:'bkg',k:`${ym}|${fn}|${fr}`,sk:sn,ym,scope:'com',rv:cur?cur.rv:0};if(!R.length)return cur&&!cur.del?Object.assign(o,{del:1}):null;
  let to='';for(const [d] of R){to=bcsTo(fn,fr,d)||'';if(to)break;}const mw=full||recMw(),len=x=>new TextEncoder().encode(x).length;
  for(const hn of [10,3,1,0]){const d={},a={};for(const [k,r] of R){const v=bkF(r,BKN),h=bkHist(r.h,hn);v._u=+r.u||0;v._by=String(r.by||'').slice(0,200);if(h)v._h=h;d[k]=v;if(mw){const w=bkF(r,RVSF),x=bkHist(r.hx,hn);if(Object.keys(w).length||x){if(x)w._hx=x;a[k]=w;}}}
    o.body={d,to};if(mw)o.amt=Object.keys(a).length?JSON.stringify(a):'';if(!hn||len(JSON.stringify(o.body))<36000&&(o.amt||'').length<16000)break;}   // 이력이 길면 최근 것만
  return o;}
/* 보낼 행(한 번에 12행까지 만들고 나머지는 수만 셈) */
function bkDiff(max){const out=[];out.more=0;if(!bkOn())return out;const ok=BCL.up.has('bkg')||recWr('bkg');
  for(const rk of [...BKG.dr.keys()]){const key='rec|bkg|'+rk;if(BCL.conf.has(key)||BCL.held.has(key))continue;const ym=rk.slice(0,7);if(!BKG.M.has(ym)){BKG.want.add(ym);out.more++;continue;}
    if(out.length>=(max||12)||!ok){out.more++;continue;}const r=bkBuild(rk);if(r)out.push(r);else bkClean(rk);}
  return out;}
function bkClean(rk){BKG.dr.delete(rk);const p=bkP(rk);for(let i=1;i<=31;i++)BKG.base.delete(bkFk(p,pad(i))+'#'+p[3]);}
/* 저장된 행 반영 */
function bkAck(x,seq){const rk=x.k+'|'+x.sk,p=bkP(rk),m=BKG.M.get(p[0]);if(!m)return;const old=m.get(rk),d={},A=x.amt!=null?recAmt(x.amt):null;
  if(!x.del)for(const k in x.body.d){const dd=k.slice(8),v=Object.assign({},x.body.d[k],A?A[k]:{}),e=old&&old.d[dd];d[dd]=bkT(v,BKN)+'.'+(A?bkT(v,RVSF):recMm()?(e||'.').split('.')[1]||bkT({},RVSF):'');
    const fk=bkFk(p,dd),id=fk+'#'+p[3],r=bkGet(fk,p[3]);if(BKG.base.has(id)){if(r&&bkMine(r,d[dd]))BKG.base.delete(id);else BKG.base.set(id,bkAll(v));}}
  m.set(rk,x.del?{rv:seq,d:{},del:1}:{rv:seq,d});BKG.tm.add(p[0]);}
/* 서버 값을 화면 자료에 넣음 / 뺌 */
function bkPut(fk,sn,v,a){const cur=bkGet(fk,sn),o=Object.assign(bkF(v,BKN),recMm()?bkF(a||{},RVSF):{});if(v._h)o.h=v._h;if(recMm()&&a&&a._hx)o.hx=a._hx;o.u=Math.max(+v._u||0,cur&&cur.u?cur.u+1:0)||Date.now();if(v._by)o.by=v._by;(DB.sales[fk]=DB.sales[fk]||{})[sn]=o;SDM.add(smon(fk));}
function bkDel(fk,sn){const h=DB.sales[fk];if(!h||!(sn in h))return;delete h[sn];if(!Object.keys(h).length)delete DB.sales[fk];SDM.add(smon(fk));BKG.t0=Date.now();}
/* 받은 행 반영 → 화면 자료를 변경한 날짜 수 */
function bkApply(L){let n=0;for(const s of L){const ym=s.k.slice(0,7),m=BKG.M.get(ym);if(!m){if(BKG.list&&!s.del)BKG.list.add(ym);continue;}const rk=s.k+'|'+s.sk,cur=m.get(rk);if(cur&&cur.rv>=s.rv)continue;n+=bkRow(rk,s,cur);}return n;}
function bkRow(rk,s,cur){const p=bkP(rk),sn=p[3],D=s.del?{}:s.body&&s.body.d||{},A=s.del||!recMm()?{}:recAmt(s.amt),nd={},cells=[];let n=0;
  for(const dd of new Set([...Object.keys(D).map(k=>k.slice(8)),...Object.keys(cur?cur.d:{})])){const k=p[0]+'-'+dd,fk=bkFk(p,dd),id=fk+'#'+sn,v=D[k],a=A[k],r=bkGet(fk,sn),e=cur?cur.d[dd]:undefined,sv=v?Object.assign(bkF(v,BKN),bkF(a||{},recMm()?RVSF:[])):null,se=sv?bkEnt(sv):undefined;if(sv)nd[dd]=se;
    if(r?se===bkEnt(r):se===undefined){BKG.base.delete(id);continue;}   // 이미 같은 내용
    const put=()=>{if(sv)bkPut(fk,sn,v,a);else bkDel(fk,sn);BKG.base.delete(id);n++;};
    if(!BKG.dr.has(rk)||(r?e!==undefined&&bkMine(r,e):e===undefined)){put();continue;}   // 이 기기에 보내지 않은 변경이 없는 날짜
    if(se===e)continue;   // 이 날짜는 서버 값이 그대로 → 내 변경 유지
    if(!r){put();continue;}if(!sv){BKG.base.set(id,{});continue;}   // 정리와 수정이 겹치면 수정한 쪽을 남김
    const b=BKG.base.get(id)||{},o=Object.assign({},r),nz=x=>x==null?null:x;let c=0;
    for(const f of recMw()?SALESF:BKN){const l=nz(r[f]),q=nz(b[f]),t=nz(sv[f]);if(l===t)continue;if(l===q){if(t==null)delete o[f];else o[f]=t;c=1;}else if(t!==q)cells.push({d:k,f,v:t});}
    if(recMm()&&!recMw())for(const f of RVSF){if(sv[f]==null)delete o[f];else o[f]=sv[f];c=1;}
    BKG.base.set(id,sv);if(c){o.u=editU(r,{u:+v._u||0});o.e=editId();DB.sales[fk][sn]=o;SDM.add(p[0]);n++;}}
  const m=BKG.M.get(p[0]);m.set(rk,s.del?{rv:s.rv,d:{},del:1}:{rv:s.rv,d:nd});BKG.tm.add(p[0]);const key='rec|bkg|'+rk;
  {const has=x=>cells.some(y=>y.d===x.d&&y.f===x.f),nz=x=>x==null?null:x,L=(BKG.cc.get(rk)||[]).filter(x=>!has(x)).map(x=>D[x.d]?{d:x.d,f:x.f,v:nz(RVSF.includes(x.f)?(A[x.d]||{})[x.f]:D[x.d][x.f])}:x)   // 선택을 기다리는 칸도 방금 받은 서버 값으로
      .filter(x=>{const r=bkGet(p[1]+'|'+x.d+'|'+p[2],sn);return r&&nz(r[x.f])!==x.v;}).concat(cells);
    if(L.length){BKG.cc.set(rk,L);BCL.conf.set(key,1);BCL.held.delete(key);}else if(BKG.cc.has(rk)){BKG.cc.delete(rk);BCL.conf.delete(key);}}
  if(n)BCL.recCh.add('bkg');return n;}
/* ── 달 받기 ── */
const bkQ=()=>`gen=${BCL.ctx.gen}&acl=${encodeURIComponent(BCL.ctx.acl)}`;
function bkErr(r){if(r.status===409&&r.resync)return {resync:1};return bclErr(r);}
async function bkList(){const tok=BCL.tok,r=await gApi('GET','bc/bk?'+bkQ());if(tok!==BCL.tok)throw BCL_STALE;if(!r.ok)throw bkErr(r);BKG.list=new Set(r.list||[]);BKG.cnt=BKG.list.size;return BKG.list;}
async function bkFetch(ym){const tok=BCL.tok,out=[];if(BKG.list&&!BKG.list.has(ym))return out;let after='';
  for(let i=0;i<2000;i++){const r=await gApi('GET',`bc/bk?${bkQ()}&ym=${ym}${after?'&after='+encodeURIComponent(after):''}`);if(tok!==BCL.tok)throw BCL_STALE;if(!r.ok)throw bkErr(r);
    for(const x of r.rows||[]){const o=recNorm(x);if(o)out.push(o.s);}if(r.done)return out;if(!r.after||r.after===after)throw {message:'bad page'};after=r.after;}throw {message:'too many pages'};}
const bkKeys=ym=>{const S=new Set();for(const fk in DB.sales)if(smon(fk)===ym)for(const sn in DB.sales[fk])S.add(bkRk(fk,sn));return S;};
/* 받은 달을 화면에 맞춤: 표시되지 않은 이 기기 값은 서버 값으로, 보내지 않은 변경은 합침 */
function bkSet(ym,rows){for(const rk of bkKeys(ym))if(!BKG.dr.has(rk)){const p=bkP(rk);for(let i=1;i<=31;i++)bkDel(bkFk(p,pad(i)),p[3]);}
  BKG.M.set(ym,new Map());BKG.want.delete(ym);BKG.tm.add(ym);bkApply(rows);BCL.recCh.add('bkg');}
async function bkSave(){dbBump();BCL.putN++;BCL.n++;DB.bcl={n:BCL.n};const ok=await bclDevSave();if(ok)await bclPersist();bclPaint();return ok;}
const bkWin=()=>{const a=[],y=+today().slice(0,4),m=+today().slice(5,7)-1;for(let i=-1;i<=6;i++)a.push(new Date(Date.UTC(y,m+i,1)).toISOString().slice(0,7));return a;};
/* 처음 함께 사용할 때: 이 기기에만 있던 기록은 보관하고, 화면 자료를 모두 서버 자료로 */
async function bkTake(){const tok=BCL.tok;await bkList();const loc=new Set();for(const fk in DB.sales)loc.add(smon(fk));const G=new Map();for(const ym of bkWin())loc.add(ym);
  for(let i=0;;i++){for(const ym of [...loc].sort())if(!G.has(ym))G.set(ym,await bkFetch(ym));await bclIdle(Object.keys(DB.sales).length&&i<3?0:1);if(tok!==BCL.tok)throw BCL_STALE;if(!bclSame())throw {swap:1};
    for(const fk in DB.sales)loc.add(smon(fk));if([...loc].every(ym=>G.has(ym)))break;}   // 받는 사이에 다른 달을 입력했으면 그 달도 받아 비교
  bkReset();BCL.rk.add('bkg');let ver=dbVer(),rows=[];
  for(const [ym,R] of G){const H=new Map(R.map(s=>[s.k+'|'+s.sk,s]));for(const rk of bkKeys(ym)){const s=H.get(rk),p=bkP(rk),A=s?recAmt(s.amt):{};let df=!s;if(s)for(let i=1;i<=31&&!df;i++){const dd=pad(i),k=ym+'-'+dd,r=bkGet(bkFk(p,dd),p[3]),v=s.body.d[k];if(r&&(!v||bkEnt(r)!==bkEnt(Object.assign({},v,A[k]||{}))))df=true;}
      if(df){const r=bkBuild(rk,1);if(r)rows.push(['rec|bkg|'+rk,r]);}}}
  if(rows.length&&!await bclBak({why:'kind',rows},BKG.ow)){BCL.rk.delete('bkg');throw {dev:1,wait:600e3};}if(tok!==BCL.tok)throw BCL_STALE;
  if(dbVer()!==ver&&BKG.dr.size){BCL.rk.delete('bkg');throw {swap:1};}   // 보관하는 사이에 입력함 → 아무것도 바꾸지 않고 처음부터 다시
  BKG.ow='';for(const [ym,R] of G)bkSet(ym,R);DB.bkS=1;salesFlag(true);await bkSave();try{teamUI();}catch(e){}
  if(rows.length||BKG.cnt)noticeMsg(tL(`예약 기록을 서버에서 함께 사용합니다.${rows.length?` 이 기기에만 있던 ${rows.length}건은 보관했습니다.`:''}`,`Bookings: now shared from the server.${rows.length?` ${rows.length} device-only records were kept aside.`:''}`),rows.length?1:0);}
function bkReset(){for(const ym of BKG.M.keys())bclKv('bk:'+ym,null);BKG.M=new Map();BKG.dr=new Map();BKG.base=new Map();BKG.cc=new Map();BKG.want=new Set();BKG.tm=new Set();BKG.t0=Date.now();for(const M of [BCL.conf,BCL.held])for(const k of [...M.keys()])if(k.startsWith('rec|bkg|'))M.delete(k);}
const bkDirtyRows=()=>[...BKG.dr.keys()].map(rk=>bkBuild(rk,1)).filter(Boolean).map(r=>[bclKey(r),r]);
/* 회사 설정 · 권한에 맞춤 */
async function bkKind(){const want=bkSrv(),rd=!!BCL.pm.cr,has=BCL.rk.has('bkg');
  if(want&&rd){BKG.hid=0;if(!has){if(BCL.up.has('bkg')){BCL.rk.add('bkg');BCL.up.delete('bkg');DB.bkS=1;await bkSave();}else await bkTake();}return;}
  if(want){const rows=has?bkDirtyRows():Object.keys(DB.sales).length?[...new Set(Object.keys(DB.sales).map(smon))].flatMap(ym=>[...bkKeys(ym)].map(rk=>bkBuild(rk,1)).filter(Boolean).map(r=>[bclKey(r),r])):[];   // 볼 권한이 없음 → 화면에 남기지 않음
    if(!has&&BKG.hid&&!Object.keys(DB.sales).length)return;if(rows.length&&!await bclBak({why:'kind',rows},BKG.ow))throw {dev:1,wait:600e3};BKG.ow='';BCL.rk.delete('bkg');bkReset();BKG.hid=1;DB.sales={};DB.bkS=1;salesFlag(true);BCL.recCh.add('bkg');await bkSave();return;}
  BKG.hid=0;if(!has)return;BCL.rk.delete('bkg');bkReset();DB.bkS=0;await bkSave();noticeMsg(tL('예약 기록은 다시 이 기기에 저장됩니다.','Bookings are saved on this device again.'),1);}
/* 한 바퀴마다: 필요한 달 받기 · 하루 한 번 정리 */
async function bkSync(){if(!BCL.rk.has('bkg'))return;if(!BKG.list)await bkList();for(const ym of bkWin())if(!BKG.M.has(ym))BKG.want.add(ym);const tok=BCL.tok,G=[];
  for(const ym of [...BKG.want].sort())if(BKG.M.has(ym))BKG.want.delete(ym);else G.push([ym,await bkFetch(ym)]);
  if(G.length){if(G.some(x=>x[1].length))await bclIdle();if(tok!==BCL.tok)throw BCL_STALE;if(!bclSame())throw {swap:1};for(const [ym,R] of G)bkSet(ym,R);if(!await bkSave())throw {dev:1};}   // 모두 받은 뒤 한 번에 반영(입력 중이면 한 번만 기다림)
  if(BKG.thinD!==today()&&recWr('bkg')&&recMw()&&!BKG.dr.size){BKG.thinD=today();const r=await gApi('POST','bc/thin',{});if(r.ok&&r.go){BKG.add=1;let x;try{x=thinSales(today());}finally{BKG.add=0;}u().thinAt=today();if(x.removed){BKG.t0=Date.now();dbBump();clearTimeout(saveT);saveT=setTimeout(saveNow,50);bclKick(400);}}}}
/* ── 이 기기 보관 · 다시 열기 ── */
async function bkPersist(){for(const ym of [...BKG.tm]){BKG.tm.delete(ym);const m=BKG.M.get(ym);if(m&&await bclKv('bk:'+ym,{ctx:BCL.ctx.key,m:new Map(m)})!==true){BKG.tm.add(ym);return false;}}return true;}
const bkState=()=>({ms:[...BKG.M.keys()],dr:[...BKG.dr],base:[...BKG.base],cc:[...BKG.cc],hid:BKG.hid,thinD:BKG.thinD});
/* 화면 자료와 지문을 모두 대조: 다르면 보내지 않은 변경 · 없어졌으면 그 달을 다시 받음 */
async function bkBoot(b){bkMem(b);if(!BCL.rk.has('bkg')||!b)return;const lost=new Set();for(const ym of b.ms||[]){const x=await bclKv('bk:'+ym);if(x&&x.ctx===BCL.ctx.key&&x.m instanceof Map)BKG.M.set(ym,x.m);else lost.add(ym);}
  const S=new Set();for(const fk in DB.sales){const ym=smon(fk),m=BKG.M.get(ym),dd=fk.split('|')[1].slice(8);for(const sn in DB.sales[fk]){const rk=bkRk(fk,sn);if(!m){lost.add(ym);continue;}const c=m.get(rk),e=c&&c.d[dd];if(e===undefined||!bkMine(DB.sales[fk][sn],e))BKG.dr.set(rk,BKG.dr.get(rk)||1);S.add(rk+'|'+dd);}}
  for(const [ym,m] of BKG.M)for(const [rk,c] of m)if(!c.del&&!lost.has(ym)&&BKG.dr.get(rk)!==2)for(const dd in c.d)if(!S.has(rk+'|'+dd)){lost.add(ym);break;}
  for(const ym of lost){BKG.M.delete(ym);BKG.want.add(ym);}}
function bkMem(b){BKG.M=new Map();BKG.want=new Set();BKG.tm=new Set();BKG.list=null;BKG.t0=Date.now();BKG.dr=new Map(b&&b.dr||[]);BKG.base=new Map(b&&b.base||[]);BKG.cc=new Map(b&&b.cc||[]);BKG.hid=b&&b.hid||0;BKG.thinD=b&&b.thinD||'';}
/* 계정 · 권한 · 자료가 바뀌어 처음부터 다시 맞출 때(bclRebase): 보내지 않은 변경을 돌려줌(아직 아무것도 지우지 않음) */
async function bkRebase(old,why){let rows=[];if(why==='ctx'&&old&&(old.rk||[]).includes('bkg')){bkMem(old.bk);rows=bkDirtyRows();}return rows;}
/* 보관이 끝난 뒤에만: 앞 계정(권한)이 받아 둔 예약 자료와 지문을 지움 */
function bkWipe(old,why){if(why==='ctx'&&old&&(old.rk||[]).includes('bkg')){DB.sales={};salesFlag(true);BCL.recCh.add('bkg');}for(const ym of old&&old.bk&&old.bk.ms||[])bclKv('bk:'+ym,null);bkMem(null);}
/* ── 선택 ── */
async function bkPick(key,how){const rk=key.slice(8),p=bkP(rk),C=BKG.cc.get(rk);BCL.conf.delete(key);const held=BCL.held.delete(key);BKG.cc.delete(rk);if(how!=='theirs')return;
  if(C){for(const c of C){const fk=p[1]+'|'+c.d+'|'+p[2],r=bkGet(fk,p[3]);if(!r)continue;const o=Object.assign({},r);if(c.v==null)delete o[c.f];else o[c.f]=c.v;o.u=editU(r);o.e=editId();DB.sales[fk][p[3]]=o;SDM.add(p[0]);}BKG.dr.set(rk,1);BCL.recCh.add('bkg');return;}
  if(held){const r=await gApi('POST','bc/rows',{keys:[['rec','bkg',p.slice(0,3).join('|'),p[3]]]});if(!r.ok){BCL.held.set(key,tL('서버 값을 받지 못했습니다. 잠시 후 다시 시도해 주세요.','Could not load the server value. Please try again shortly.'));return;}
    for(let i=1;i<=31;i++)bkDel(bkFk(p,pad(i)),p[3]);bkClean(rk);const o=r.rows[0]&&recNorm(r.rows[0]),m=BKG.M.get(p[0]);if(m)m.delete(rk);BKG.tm.add(p[0]);if(o)bkApply([o.s]);BCL.recCh.add('bkg');}}
const BK_EN={b:'Booked',j:'Business',w:'Premium',y:'Economy',g:'Group',wl:'Waitlist',tk:'Ticketed',fr:'Average fare',rev:'Revenue',anc:'Ancillary',dir:'Direct',agt:'Agency',con:'Connecting',tg:'Target',ly:'Last year',au:'Seats for sale',fl:'Boarded',pc:'Children',pi:'Infants',fc:'Children boarded',fi:'Infants boarded',gsh:'Go-show'};
const bkFn=k=>{const [d,f]=k.split('#');return d.slice(5)+' '+(SDL.lang==='en'?BK_EN[f]||f:f==='gsh'?'고쇼':(CSV_ALIAS[f]||[f])[0]);};
function bkSide(key,mine){const rk=key.slice(8),p=bkP(rk),o={};for(const c of BKG.cc.get(rk)||[]){const r=bkGet(p[1]+'|'+c.d+'|'+p[2],p[3]);o[c.d+'#'+c.f]=mine?(r&&r[c.f]!=null?r[c.f]:null):c.v;}return o;}
const bkLabel=key=>{const p=bkP(key.slice(8));return `<b>${tL('예약 기록','Bookings')}</b> · ${esc(p[1])} · ${esc(p[2])} · ${tL(`기준일 ${esc(p[3])}`,`as of ${esc(p[3])}`)}`;};
/* 보관본의 행이 지금 서버와 다른지 · 다시 넣기 */
function bkBakDf(r){const rk=r.k+'|'+r.sk,m=BKG.M.get(r.ym);if(!m)return true;const c=m.get(rk),A=recAmt(r.amt);return Object.entries(r.body.d).some(([k,v])=>{const e=c&&c.d[k.slice(8)];return e===undefined||!bkMine(Object.assign({},v,A[k]||{}),e);});}
async function bkBakPut(rows){for(const ym of new Set(rows.map(r=>r.ym)))if(!BKG.M.has(ym)){bkSet(ym,await bkFetch(ym));}
  for(const r of rows){const rk=r.k+'|'+r.sk,p=bkP(rk),A=recAmt(r.amt),cells=[],c=BKG.M.get(p[0]).get(rk);
    for(const k in r.body.d){const v=Object.assign({},r.body.d[k],recMw()?A[k]||{}:{}),dd=k.slice(8),e=c&&c.d[dd];if(e!==undefined&&bkMine(v,e))continue;const fk=bkFk(p,dd),cur=bkGet(fk,p[3]),o=Object.assign({},cur||{});
      for(const f of recMw()?SALESF:BKN){const x=v[f]==null?null:v[f],y=cur&&cur[f]!=null?cur[f]:null;if(x===y)continue;cells.push({d:k,f,v:y});if(x==null)delete o[f];else o[f]=x;}
      if(cur)BKG.base.set(fk+'#'+p[3],bkAll(cur));o.u=editU(cur||{},{u:+v._u||0});o.e=editId();o.by=v._by||u().me||'';(DB.sales[fk]=DB.sales[fk]||{})[p[3]]=o;SDM.add(p[0]);}
    if(cells.length){BKG.dr.set(rk,1);BKG.cc.set(rk,cells);BCL.conf.set('rec|bkg|'+rk,1);}}BCL.recCh.add('bkg');BCL.putN++;}
/* ── 메이커: 이 기기 자료 등록 ── */
async function bkUp(){await bkList();const ms=new Set(BKG.list);for(const fk in DB.sales)ms.add(smon(fk));bkReset();
  for(const ym of [...ms].sort()){const R=await bkFetch(ym),m=new Map();for(const s of R){const d={},A=recAmt(s.amt);for(const k in s.body.d)d[k.slice(8)]=bkEnt(Object.assign({},s.body.d[k],A[k]||{}));m.set(s.k+'|'+s.sk,{rv:s.rv,d});}
    BKG.M.set(ym,m);BKG.tm.add(ym);for(const rk of new Set([...m.keys(),...bkKeys(ym)]))BKG.dr.set(rk,1);}
  BCL.up.add('bkg');const all=BKG.dr.size;let last=-1,t=Date.now();clearTimeout(saveT);saveT=setTimeout(saveNow,50);
  for(;;){await new Promise(r=>setTimeout(r,250));if(!bclLive()||!BCL.up.has('bkg')||[...BCL.held.keys()].some(k=>k.startsWith('rec|bkg|')))return false;const n=BKG.dr.size;if(n!==last){last=n;t=Date.now();}else if(Date.now()-t>90e3||BCL.off)return false;
    if(!BCL.busy&&!BCL.out&&!saveT&&!SAVING){if(!bkDiff(1).length&&!BKG.dr.size)return true;bclRun();}
    recDraw(tL(`예약 기록을 등록하는 중입니다(${(all-n).toLocaleString()} / ${all.toLocaleString()}).`,`Registering bookings (${(all-n).toLocaleString()} / ${all.toLocaleString()}).`));}}
/* 자료 쪽 연결점 */
SALEF={ed(fk,sn,prev){if(!bkOn())return;const id=fk+'#'+sn;if(!BKG.add&&!BKG.base.has(id))BKG.base.set(id,prev?bkAll(prev):{});const rk=bkRk(fk,sn);BKG.dr.set(rk,BKG.add?2:BKG.dr.get(rk)||1);BKG.bp=1;},
  need(ym){if(!BCL.rk.has('bkg')||BKG.M.has(ym)||BKG.want.has(ym)||!BKG.list)return;if(!BKG.list.has(ym)){BKG.M.set(ym,new Map());BKG.tm.add(ym);return;}BKG.want.add(ym);clearTimeout(BKG.kt);BKG.kt=setTimeout(()=>bclRun(),200);},
  can:()=>recCan('bkg'),money:()=>recRevW('bkg'),fresh:(fk,r)=>!bkOn()||(+r.u||0)>BKG.t0};
window.__bk={BKG,bkDiff,bkBuild,bkApply,bkList,bkPick,bkEnt,bkRow};
