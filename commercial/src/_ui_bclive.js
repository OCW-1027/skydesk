/* ══════════ 3.193.0 A6 3단계 — 바차트 「서버에만 저장」 엔진(편별 변경 inst · 블록 blocks) ══════════
   켜짐: 회사 설정(bc_meta live, 메이커가 켬 · 기본 꺼짐)이 켜진 회사에서 Garrula 동기화 응답의 신호(r.bc)로 시작. 꺼지면 이 기기 저장으로 그대로 계속.
   원칙
   ① 서버 확정본(BCL.srv: 키 → 판 · 삭제 · 본문)과 화면 자료(DB.inst · DB.blocks)의 차이가 곧 「보낼 것」 — 편집 기록을 따로 쌓지 않음. 기기가 꺼졌다 켜져도 차이를 다시 구해 이어 보냄.
   ② 보내기: 차이 → 한 묶음(10줄 · 50,000바이트) → 요청 번호(rid)와 함께 기기에 적어 둔 뒤 bc/save(기준 판 rv). 응답이 끊기면 같은 rid · 같은 내용으로 다시(서버 영수증으로 한 번만 반영).
   ③ 받기: 처음 bc/full, 이후 bc/pull(끝 순번 고정 · 모두 모은 뒤 한 번에 반영). 화면 자료 → 이 기기 저장 → 위치 기록 순서(기기 저장보다 위치가 앞서면 낡은 값을 「내 변경」으로 잘못 올릴 수 있어서).
      받은 행은 확정본과 화면 자료에 같이 넣으므로 받기만으로는 보낼 것이 생기지 않음. 내 저장의 응답 순번으로 위치를 건너뛰지 않음.
   ④ 충돌: 보내지 않은 내 변경이 있는 행을 다른 사람이 변경(받을 때 발견) 또는 409 → 자동으로 덮지 않고 「내 변경 · 서버 값」 선택을 기다림(BCL.conf). 내용이 같아졌으면 조용히 맞춤.
   ⑤ 연결 끊김: 차이는 화면 자료에 남고 다시 연결되면 순서대로. 계정 · 회사 · 복구 세대 · 권한 표시가 바뀌면 보내지 않고 보관(bak)한 뒤 서버 자료로 맞춤(안내).
   ⑥ 편성 비교: 기기별 자동 비교는 알림을 쓰지 않음(관찰만). 서버 일감(bc_cmp)을 임대한 화면만, 서버 순번까지 받은 자료로 계산해 알림 저장 + 일감 완료를 한 거래로.
   이 창(원래 창)만 엔진을 돌림 — 분리 창 · 잠긴 탭의 편집은 이 기기 저장을 거쳐 원래 창이 보냄. 기준 판(패턴)은 _ui_bcbase.js, 영업 기록(rec)은 _ui_bcrec.js */
const BCL={rk:new Set(),up:new Set(),hid:new Set(),recCh:new Set(),rkS:'',rkQ:0,pm:null,roN:0,needFull:0,restQ:0,restT:0,putN:0,putS:0,wait:0,holdT:0,aclQ:0,aclT:0,solo:new Set(),permT:0,permN:0,on:0,ready:0,busy:0,again:0,tok:0,ctx:null,srv:new Map(),cur:{seq:0,ord:-1},out:null,n:0,conf:new Map(),held:new Map(),mass:null,massOk:0,off:0,offN:0,offT:0,sig:null,needPull:0,obs:{n:0,unsent:0,behind:0},last:0,unsent:0,ro:0,rest:null,cmpT:0,cfgT:0,note:'',why:''};
const BCL_STALE={stale:1},BCL_ROWS=10,BCL_BYTES=50000;
const bclOwner=()=>{try{return !TABOFF&&!POP&&!window.SD_DEMO&&!window.SD_APP&&!window.__bclHold&&typeof GS!=='undefined'&&GS.on&&GS.me&&lgSrv()&&storeMode!=='none'?GS.me.id:'';}catch(e){return '';}};
const bclLive=()=>!!(BCL.on&&BCL.ready&&bclOwner());
const bclErr=r=>({net:!!(r.net||!r.status||r.status>=500||r.status===429),status:r.status||0,message:r.err||''});
const bclRid=()=>{const a=crypto.getRandomValues(new Uint8Array(15));return 'L'+Array.from(a,v=>v.toString(36).padStart(2,'0')).join('').slice(0,24);};
/* 이 기기 보관(IndexedDB sd-bcl): state = 위치 · 확정본 · 보내던 묶음, bak = 보내지 않고 보관한 자료(최근 5건). 값 undefined = 읽기 · null = 삭제. 결과: 쓰기 true · 읽기 값(없으면 null) · 실패하면 쓰기 null, 읽기 undefined */
function bclKv(key,value){const NG=value===undefined?undefined:null;return new Promise(res=>{let q;try{q=indexedDB.open('sd-bcl',1);}catch(e){return res(NG);}
  q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onerror=q.onblocked=()=>res(NG);
  q.onsuccess=()=>{const db=q.result;try{const tx=db.transaction('kv',value===undefined?'readonly':'readwrite'),s=tx.objectStore('kv');let r=null;
      if(value===undefined)r=s.get(key);else if(value===null)s.delete(key);else s.put(value,key);
      tx.oncomplete=()=>res(value===undefined?(r.result===undefined?null:r.result):true);tx.onabort=tx.onerror=()=>res(NG);}catch(e){res(NG);}finally{db.close();}};}).catch(()=>NG);}
/* 비교용 본문: 편은 [출발일, 기지, 원래 기재, 본문(파생 칸 fr · to 제외)], 블록은 [종류, 기재, 시작, 끝, 본문]. 패턴에서 구하는 도착지(to)는 기기마다 다를 수 있어 비교에서 뺌(서로 다시 올리는 일을 막음) */
function bclCore(r){if(r.tb==='rec')return recCore(r);if(r.tb==='block')return mkcStable([String(r.kind||'blk'),String(r.tail),r.s,r.e,r.body||{}]);
  const b=Object.assign({},r.body||{});delete b.fr;delete b.to;return mkcStable([r.d1||'',r.stn||'',String(r.t0||''),b]);}
/* 자동 배정만 된 편(기재 = 원래 기재, 다른 칸 없음) — 화면이 기간을 열 때 스스로 넣는 값이라 사람의 변경으로 보지 않음. 서버에 다른 값이 먼저 있으면 묻지 않고 서버 값을 씀 */
const bclAuto=c=>{if(!c)return false;try{const b=JSON.parse(c)[3],k=Object.keys(b);return k.length===2&&b.t!=null&&b.t===b.t0;}catch(e){return false;}};
/* 서버가 준 행(전체 받기 · 이어 받기 · 409의 최신값) → { key, s:{rv, del, c} } */
function bclNorm(x){if(x.tb==='rec')return recNorm(x);const d=x.d||x,tb=x.tb,k=x.key?x.key[1]:x.k,del=x.del?1:0;if((tb!=='inst'&&tb!=='block')||typeof k!=='string'||!Number.isInteger(x.rv))return null;
  return {key:tb+'|'+k,s:{rv:x.rv,del,c:del?'':bclCore({tb,kind:d.kind,tail:d.tail,s:d.s,e:d.e,d1:d.d1,stn:d.stn,t0:d.t0,body:d.body||{}})}};}
/* 화면 자료 → 키 → { r(올릴 행), c(비교용 본문) } */
function bclLocal(srv){const M=new Map();for(const [key,row] of bcsLocal()){const r=JSON.parse(JSON.stringify(row));M.set(key,{r,c:bclCore(r)});}return recLocal(M,srv);}
const bclBlk=(id,c)=>{const [kind,tail,s,e,body]=JSON.parse(c);return Object.assign({},body,{id,tail,s,e,kind});};
/* 서버 값을 화면 자료에 넣음 */
function bclPut(key,s){BCL.putN++;if(key.startsWith('rec|'))return recPut(key,s);const i=key.indexOf('|'),tb=key.slice(0,i),k=key.slice(i+1);
  if(tb==='inst'){if(s.del){if(!(k in DB.inst))return 0;delete DB.inst[k];return 1;}DB.inst[k]=JSON.parse(s.c)[3];return 1;}
  const at=DB.blocks.findIndex(b=>b.id===k);if(s.del){if(at<0)return 0;DB.blocks.splice(at,1);return 1;}
  const nb=bclBlk(k,s.c);if(at<0)DB.blocks.push(nb);else DB.blocks[at]=nb;return 1;}
/* 받은 행이 되돌리기 · 다시 실행에 남은 옛 값으로 덮이지 않게: 편은 그 키를 기록에서 빼고, 블록은 기록 속 블록 목록에 같은 변경을 넣음 */
function bclUndoFix(ch){const bl=ch.filter(([k])=>k.startsWith('block|'));
  for(const tx of UNDO.concat(REDO)){for(const [key] of ch)if(key.startsWith('inst|'))delete tx.inst[key.slice(5)];
    if(!bl.length)continue;let a;try{a=JSON.parse(tx.blocks);}catch(e){continue;}
    for(const [key,s] of bl){const id=key.slice(6),at=a.findIndex(b=>b.id===id);if(s.del){if(at>=0)a.splice(at,1);}else if(at<0)a.push(bclBlk(id,s.c));else a[at]=bclBlk(id,s.c);}
    tx.blocks=JSON.stringify(a);}}
function bclSelFix(){try{if(sel&&sel.kind==='blk'&&!DB.blocks.some(b=>b.id===sel.id))sel=null;if(swap&&swap.blk&&!DB.blocks.some(b=>b.id===swap.blk))swap=null;}catch(e){}}
function bclPaint(){recPaint();try{const t=popCur(),sl=chart.scrollLeft;if(t==='chart'){refresh();chart.scrollLeft=sl;}else if(t==='dash')renderDash();else if(t==='entry')refresh();try{renderDetail();}catch(e){}}catch(e){}}
/* 바를 끌고 있거나 입력 칸에 쓰는 중이면 잠시 기다림(끌기는 최대 30초 · 입력은 10초). 변경 묶음(begin ~ end)은 한 동작 안에서 끝나므로 여기서 열려 있지 않음 */
async function bclIdle(now){for(let i=0;i<60;i++){const a=document.activeElement,typing=!now&&i<20&&a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&!a.closest('#mgDlg');if(!drag&&!typing)return;await new Promise(r=>setTimeout(r,500));}}
/* 이 기기 저장이 끝난 뒤에만 위치를 적음 */
async function bclDevSave(){const g0=TABGEN,n=BCL.putN;clearTimeout(saveT);try{await saveNow();}catch(e){}const ok=!SAVEBAD&&TABGEN!==g0;if(ok&&n>BCL.putS)BCL.putS=n;return ok;}
/* 확정본 · 위치 · 확인 항목 기록. 화면에 넣은 서버 값이 있으면 이 기기 저장부터 끝냄 — 확정본이 앞서면 다시 열었을 때 기기의 옛 값을 「내 변경」으로 보내게 됨.
   이 기기에 저장하지 못하면 false(기록하지 않음). raw = 확인 표시를 먼저 남겨야 하는 곳(보관한 변경 다시 넣기) */
async function bclPersist(raw){if(!BCL.ctx)return null;const bk0=BCL.rk.has('bkg')||BCL.up.has('bkg')||BKG.tm.size;const tok=BCL.tok;if(!raw)for(let i=0;BCL.putS<BCL.putN;i++){if(i>4||!await bclDevSave())return false;if(tok!==BCL.tok)return false;}
  if(bk0&&!await bkPersist())return false;if(tok!==BCL.tok)return false;
  return bclKv('state',{bk:bkState(),ctxKey:BCL.ctx.key,acl:BCL.ctx.acl,cur:Object.assign({},BCL.cur),srv:new Map(BCL.srv),out:BCL.out,n:BCL.n,conf:[...BCL.conf.keys()],held:[...BCL.held],fmt:BCL.needFull?1:3,rk:[...BCL.rk],hid:[...BCL.hid],pm:BCL.pm,rvf:BCL.ctx.rvf,t:Date.now()});}
/* 보관 → 저장됐으면 true. 앞서 보관한 것을 읽지 못하면 덮어쓰지 않고 false */
async function bclBak(o,uid){const a0=await bclKv('bak');if(a0===undefined)return false;const a=a0||[];a.push(Object.assign({t:Date.now(),uid:uid||GS.me&&GS.me.id},o));while(a.length>8)a.shift();return await bclKv('bak',a)===true;}
/* ── 받기 ── */
async function bclFull(){const tok=BCL.tok,c=BCL.ctx,E=encodeURIComponent;let srv=new Map(),after='',end=null,again=0;
  for(let i=0;i<600;i++){const r=await gApi('GET','bc/full?lim=500'+(end==null?'':`&gen=${c.gen}&end=${end}&acl=${E(c.acl)}`+(after?`&after=${E(after)}`:'')));if(tok!==BCL.tok)throw BCL_STALE;
    if(!r.ok){if(r.status===409&&r.resync&&again++<2){srv=new Map();after='';end=null;if(r.gen!==c.gen||r.acl!==c.acl)throw {resync:1};continue;}throw bclErr(r);}
    if(r.gen!==c.gen||r.acl!==c.acl)throw {resync:1};
    for(const x of r.rows||[]){const o=bclNorm(x);if(o)srv.set(o.key,o.s);}
    end=r.end;if(r.done){if(!Number.isInteger(r.seq)||!Number.isInteger(r.ord))throw {message:'bad cursor'};return {srv,cur:{seq:r.seq,ord:r.ord}};}
    if(!r.after||r.after===after)throw {message:'bad page'};after=r.after;}
  throw {message:'too many pages'};}
async function bclPull(){const tok=BCL.tok,c=BCL.ctx,rows=[];let seq=BCL.cur.seq,ord=BCL.cur.ord,end=null;
  for(let i=0;i<600;i++){const r=await gApi('GET',`bc/pull?gen=${c.gen}&seq=${seq}&ord=${ord}&acl=${encodeURIComponent(c.acl)}${end!=null?'&end='+end:''}&lim=500`);if(tok!==BCL.tok)throw BCL_STALE;
    if(!r.ok){if(r.status===409&&r.resync)throw {resync:1};throw bclErr(r);}
    if(!Number.isInteger(r.seq)||!Number.isInteger(r.ord)||r.seq<seq||(r.seq===seq&&r.ord<ord))throw {message:'bad cursor'};
    for(const x of r.rows||[])rows.push(x);end=r.end;seq=r.seq;ord=r.ord;if(r.done)return {rows,cur:{seq,ord}};
    if(!(r.rows||[]).length&&i>3&&r.seq===seq)throw {message:'no progress'};}
  throw {message:'too many pages'};}
/* 받은 행 반영. 같은 키가 여러 번이면 마지막 판만. 반환 = 화면에 넣은 행 수 */
/* 이 기기 자료가 통째로 바뀌었는지(백업 가져오기 · 전체 초기화) — 기다리는 사이에도 바뀔 수 있어 보내기 · 반영 직전마다 확인 */
const bclSame=()=>!!DB.bcl&&DB.bcl.n===BCL.n;
async function bclApply(rows,cur){const last=new Map();for(const x of rows){const o=x.norm||bclNorm(x);if(!o)continue;const p=last.get(o.key);if(!p||o.s.rv>=p.rv)last.set(o.key,o.s);}
  await bclIdle();if(!bclSame())throw {swap:1};const L=bclLocal(),ch=[],bks=[];for(const [key,s] of last)if(s.bk){bks.push(s);last.delete(key);}const bn=bkApply(bks);
  for(const [key,s] of last){const old=BCL.srv.get(key);if(old&&old.rv>=s.rv)continue;
    const x=L.get(key),lc=x?x.c:null,oc=old&&!old.del?old.c:null,sc=s.del?null:s.c;BCL.srv.set(key,s);if(!bclAct(key))continue;
    if(lc===sc){BCL.conf.delete(key);BCL.held.delete(key);continue;}   // 이미 같은 내용(내 저장이 돌아온 것 포함)
    if(lc===oc&&!BCL.conf.has(key)){ch.push([key,s]);continue;}   // 이 기기에 보내지 않은 변경이 없는 행 → 받은 값으로
    if(oc===sc&&!BCL.conf.has(key))continue;   // 서버 내용은 그대로(판만 오름) → 내 변경은 다음에 새 판으로 보냄
    if(oc===null&&key.startsWith('inst|')&&bclAuto(lc)&&!BCL.conf.has(key)){ch.push([key,s]);continue;}   // 내 쪽은 자동 배정뿐 → 서버 값으로
    {const m=recTry(key,old,lc,s,L);if(m){ch.push([key,m]);continue;}}   // 영업 기록은 서로 다른 칸이면 합침 → 다음에 새 판으로 보냄
    BCL.conf.set(key,1);BCL.held.delete(key);}   // 보내지 않은 내 변경이 있는 행을 다른 사람이 변경 → 덮지 않고 선택 대기
  if(ch.length||bn){BCL.putN++;for(const [key,s] of ch)bclPut(key,s);bclUndoFix(ch);bclSelFix();dbBump();BCL.n++;DB.bcl={n:BCL.n};
    if(!await bclDevSave()){bclPaint();BCL.note='dev';return ch.length;}   // 이 기기 저장이 안 됐으면 위치를 적지 않음(다음에 같은 행을 다시 받아도 판이 같아 건너뜀)
    bclPaint();}
  BCL.cur=cur;if(BCL.sig&&cur.seq>BCL.sig.seq)BCL.sig.seq=cur.seq;await bclPersist();return ch.length;}
/* ── 보내기 ── */
function bclDiff(L){const out=[],wait=k=>BCL.conf.has(k)||BCL.held.has(k),skip=k=>wait(k)||k.startsWith('rec|grp|')&&wait(recPair(k));   /* 왕복 단체는 한쪽이 선택 대기면 다른 쪽도 보내지 않음 */recDiff(L,out,skip);
  for(const [key,x] of L){if(skip(key))continue;const s=BCL.srv.get(key);if(!s||s.del)out.push(Object.assign({},x.r,{rv:s?s.rv:0}));else if(s.c!==x.c)out.push(Object.assign({},x.r,{rv:s.rv}));}
  for(const [key,s] of BCL.srv){if(s.del||L.has(key)||skip(key)||key.startsWith('rec|'))continue;const i=key.indexOf('|'),tb=key.slice(0,i),k=key.slice(i+1);
    if(tb==='block'){const a=JSON.parse(s.c);out.push({tb,k,rv:s.rv,del:1,kind:a[0],tail:a[1],s:a[2],e:a[3]});}else out.push({tb,k,rv:s.rv,del:1});}
  const b=bkDiff();for(const r of b)out.push(r);out.more=b.more;return out;}
const bclCnt=D=>D.length+(D.more||0);   // 만들지 않고 수만 센 예약 행까지
/* 한 묶음: 블록 먼저(같은 기재끼리 — 자리 맞바꿈이 한 거래에 들어가게), 편은 출발일 · 키 순 */
function bclTake(D){const dk=r=>{const a=r.k.split('|');return (a[a.length-2]||'')+'|'+r.k;};
  const A=D.filter(r=>r.tb==='block').sort((a,b)=>a.tail<b.tail?-1:a.tail>b.tail?1:a.k<b.k?-1:1).concat(D.filter(r=>r.tb==='inst').sort((a,b)=>dk(a)<dk(b)?-1:1)).concat(D.filter(r=>r.tb==='rec').sort((a,b)=>recOrd(a)<recOrd(b)?-1:1)),out=[];let n=40;
  for(let i=0;i<A.length;i++){const r=A[i];const so=BCL.solo.has(bclKey(r));if(out.length&&so)break;if(so)return [r];const len=x=>new TextEncoder().encode(JSON.stringify(x)).length+2,sz=len(r),q=A[i+1],two=r.kind==='grp'&&q&&q.kind==='grp'&&recPair(bclKey(r))===bclKey(q)&&(!out.length||recPair(bclKey(r))!==bclKey(out[out.length-1]));   // 왕복 단체의 두 기록은 한 묶음으로
    if(out.length&&(out.length+(two?2:1)>BCL_ROWS||n+sz+(two?len(q):0)>BCL_BYTES))break;out.push(r);n+=sz;}return out;}
/* 이 기기에서 새로 만든 블록 번호(B + 기기 순번)는 다른 기기와 겹칠 수 있어 처음 올리기 전에 회사 안에서 겹치지 않는 번호로 변경 */
function bclBlkIds(){let n=0;for(const b of DB.blocks||[])if(b&&/^B\d+$/.test(String(b.id))&&!BCL.srv.has('block|'+b.id)){bclBlkRe(b);n++;}if(n){dbBump();bclPaint();}return n;}
function bclBlkRe(b){const old=String(b.id),id=old+'x'+Math.random().toString(36).slice(2,7);b.id=id;
  for(const tx of UNDO.concat(REDO)){try{const a=JSON.parse(tx.blocks);let h=0;for(const x of a)if(x.id===old){x.id=id;h=1;}if(h)tx.blocks=JSON.stringify(a);}catch(e){}}
  try{if(sel&&sel.kind==='blk'&&sel.id===old)sel=Object.assign({},sel,{id});if(swap&&swap.blk===old)swap.blk=id;if(typeof AOG!=='undefined'&&AOG&&AOG.blk===old)AOG.blk=id;}catch(e){}return id;}
/* 묶음 보내기 → 'ok' | 'conf' | 'hold' | 'net'. 계정 · 세대 · 권한이 바뀌었으면 {resync}, 꺼졌으면 {off}를 던짐 */
async function bclSend(out){const tok=BCL.tok,r=await gApi('POST','bc/save',{rid:out.rid,rows:out.rows,live:1,gen:BCL.ctx.gen,acl:BCL.ctx.acl});if(tok!==BCL.tok)throw BCL_STALE;
  const keys=out.rows.map(bclKey);
  if(r.ok){for(const x of out.rows)if(x.kind==='bkg'&&x.tb==='rec')bkAck(x,r.seq);else BCL.srv.set(bclKey(x),x.del?{rv:r.seq,del:1,c:''}:{rv:r.seq,del:0,c:bclCore(x),m:x.tb==='rec'?[x.body._u,x.body._by]:undefined});BCL.out=null;keys.forEach(k=>BCL.solo.delete(k));if(BCL.sig&&keys.some(k=>k.startsWith('inst|')||k.startsWith('rec|chx|')))BCL.sig.cmp=(BCL.sig.cmp||0)+1;await bclPersist();BCL.needPull=1;return 'ok';}
  if(r.status===409&&r.off)throw {off:1};if(r.status===409&&r.resync)throw {resync:1};
  if(r.net||!r.status||r.status>=500||r.status===429||r.status===401)return 'net';   // 묶음은 그대로 두고 같은 rid로 다시
  BCL.out=null;
  if(r.status===409&&r.kinds){BCL.rkS=r.rk||'';BCL.rkQ=1;await bclPersist();return 'ok';}   // 회사가 이 종류의 서버 사용을 해제함
  if(r.status===409&&Array.isArray(r.conflict)){const C=new Map();for(const x of r.conflict){const o=bclNorm(x);if(o)C.set(o.key,o.s);}
    if(!bclSame())throw {swap:1};const L=bclLocal(),take=[];let nc=0,bn=0;
    for(const x of out.rows){const key=bclKey(x),sv=C.get(key)||{rv:0,del:1,c:'',bk:1,k:x.k,sk:x.sk};if(sv.rv===x.rv)continue;   // 이 줄은 판이 맞았음
      if(sv.rv<x.rv)throw {resync:1};   // 서버에 없는 판을 이 기기가 알고 있음(복구 등) → 처음부터
      if(x.tb==='rec'&&x.kind==='bkg'){bn+=bkApply([sv]);if(BCL.conf.has(key))nc++;continue;}
      const old=BCL.srv.get(key);if(!old||sv.rv>=old.rv)BCL.srv.set(key,sv);
      const lc=L.has(key)?L.get(key).c:null,sc=sv.del?null:sv.c;if(lc===sc)continue;   // 내용이 같아짐
      if(x.rv===0&&sv.del)continue;   // 새 행인 줄 알았는데 서버에 삭제 표식이 있음 → 그 판으로 다시
      if(x.tb==='inst'&&x.rv===0&&bclAuto(lc)){take.push([key,sv]);continue;}   // 내 쪽은 자동 배정뿐 → 서버 값으로
      if(x.tb==='block'&&x.rv===0&&!x.del){const b=DB.blocks.find(b=>b.id===x.k);if(b){bclBlkRe(b);dbBump();continue;}}   // 새 블록 번호가 겹침 → 새 번호로 다시
      {const m=recTry(key,old,lc,sv,L);if(m){take.push([key,m]);continue;}}
      BCL.conf.set(key,1);nc++;}
    if(bn)BCL.putN++;if(take.length||bn){for(const [key,sv] of take)bclPut(key,sv);bclUndoFix(take);dbBump();clearTimeout(saveT);saveT=setTimeout(saveNow,300);bclPaint();}
    await bclPersist();return nc?'conf':'ok';}
  const msg=(SDL.lang!=='en'&&r.err)||tL('서버가 이 변경을 받지 않았습니다.','The server did not accept this change.');   // 권한 · 형식 · 블록 겹침 등 → 보류(선택 대기)
  if(keys.length>1){keys.forEach(k=>BCL.solo.add(k));await bclPersist();return 'ok';}   // 묶음에서 한 줄이 거절됐을 수 있음 → 한 줄씩 다시 보내 문제가 있는 줄만 보류
  for(const k of keys){BCL.solo.delete(k);BCL.held.set(k,msg);}await bclPersist();return 'hold';}
/* ── 시작 · 맞춤 ── */
async function bclBoot(){const tok=BCL.tok,uid=bclOwner();if(!uid)throw BCL_STALE;
  const r=await gApi('GET','bc/state');if(tok!==BCL.tok)throw BCL_STALE;
  if(!r.ok){if(r.status===404)throw {off:1};throw bclErr(r);}
  if(r.uid!==uid)throw BCL_STALE;if(!r.live)throw {off:1};
  if(!r.r){BCL.why='perm';throw {off:1,perm:1};}
  BS.sv=r.base_v||0;BS.bw=r.bw?1:0;BS.need=1;BS.anc=null;BS.av=-1;BS.conf=null;
  BCL.pm={cr:r.cr?1:0,cw:r.cw?1:0,rr:r.rr?1:0,rw:r.rw?1:0,sw:r.sw?1:0,mk:r.mk?1:0};BCL.rkS=r.rk||'';BCL.rkQ=1;BCL.up.clear();
  const ctx={rvf:rvOn()?1:0,co:JSON.stringify([r.company,r.gen]),key:JSON.stringify([r.company,r.uid,r.gen]),gen:r.gen,acl:r.acl},st=await bclKv('state');if(tok!==BCL.tok)throw BCL_STALE;
  BCL.ctx=ctx;BCL.ro=r.w?0:1;const dn=DB.bcl&&Number.isInteger(DB.bcl.n)?DB.bcl.n:-1;
  if(st&&st.ctxKey===ctx.key&&st.acl===ctx.acl&&(st.rvf||0)===ctx.rvf&&st.srv instanceof Map&&st.cur&&dn>=st.n){BCL.srv=st.srv;BCL.rk=new Set(st.rk||[]);BCL.hid=new Set(st.hid||[]);BCL.needFull=st.fmt===3?0:1;await bkBoot(st.bk);if(tok!==BCL.tok)throw BCL_STALE;BCL.cur=st.cur;BCL.out=st.out||null;BCL.n=dn;BCL.conf=new Map((st.conf||[]).map(k=>[k,1]));BCL.held=new Map(st.held||[]);
    if(BCL.conf.size){const L=bclLocal();for(const k of [...BCL.conf.keys()]){if(k.startsWith('rec|bkg|'))continue;const s=BCL.srv.get(k),x=L.get(k);if((x?x.c:null)===(s&&!s.del?s.c:null))BCL.conf.delete(k);}}}
  else await bclRebase(st,!st?'first':dn<(st.n||0)&&st.ctxKey===ctx.key&&st.acl===ctx.acl&&(st.rvf||0)===ctx.rvf?'dev':'ctx');
  if(!BCL.pm.rr)await recBakStrip();if(tok!==BCL.tok)throw BCL_STALE;
  BCL.ready=1;BCL.needPull=1;BCL.mass=null;BCL.massOk=0;}
/* 서버 자료로 맞춤. 보내지 않은 변경은 보내지 않고 이 기기에 보관(why: first 처음 켬 · ctx 계정/회사/세대/권한이 바뀜 · dev 이 기기 자료가 통째로 바뀜(가져오기 · 초기화)) */
async function bclRebase(old,why){const tok=BCL.tok,F=await bclFull();if(tok!==BCL.tok)throw BCL_STALE;await bclIdle(1);
  const pm=BCL.pm,want=recList(BCL.rkS),rk=new Set(want.filter(recRd)),hid=want.filter(k=>!recRd(k)),diff=[];let ow='';
  if(why==='ctx'&&old){BCL.rk=new Set(old.rk||[]);if(old.pm)BCL.pm=old.pm;try{ow=JSON.parse(old.ctxKey)[1];}catch(e){}}else BCL.rk=rk;   // 앞 계정 · 앞 권한으로 보던 자료는 그때의 기준으로 비교
  const L=bclLocal(why==='ctx'&&old&&old.srv instanceof Map?old.srv:F.srv);if(why!=='ctx')for(const k of hid)for(const id in recS(k)){const r=recRow(k,id);if(r)L.set(bclKey(r),{r:JSON.parse(JSON.stringify(r)),c:''});}
  if(why==='ctx'&&old&&old.srv instanceof Map){for(const [key,x] of L){const s=old.srv.get(key);if(!s||s.del||s.c!==x.c)diff.push([key,x.r]);}for(const [key,s] of old.srv)if(!s.del&&!L.has(key)&&bclAct(key)&&!(key.startsWith('rec|')&&!(recKey(key)[1] in recS(recKey(key)[0]))))diff.push([key,null]);}
  else{for(const [key,x] of L){const s=F.srv.get(key);if(!s||s.del||s.c!==x.c)diff.push([key,x.r]);}}
  {const b=await bkRebase(old,why);if(tok!==BCL.tok)throw BCL_STALE;for(const x of b)diff.push(x);BKG.ow=ow;}
  BCL.pm=pm;BCL.rk=rk;
  if(why==='ctx'){const was=new Set([...(old&&old.rk||[]),...(old&&old.hid||[])]);for(const k of [...rk,...hid])if(!was.has(k))for(const id in recS(k)){const r=recRow(k,id,F.srv);if(!r)continue;const q=JSON.parse(JSON.stringify(r)),key=bclKey(q),s=F.srv.get(key);if(!s||s.del||s.c!==recC(k,q.ym,q.body,!recMm()?0:q.amt!=null?recAmt(q.amt):recSrvA(key,F.srv)))diff.push([key,q]);}}   // 이번에 새로 함께 사용하게 된 종류: 이 기기에만 있던 기록도 보관
  if(!pm.rr&&(!ow||ow===(GS.me&&GS.me.id))){const was=why==='ctx'&&old?new Set([...(old.rk||[]),...(old.hid||[])]):new Set(),lo=recLoc([...rk,...hid].filter(k=>!was.has(k)));if(lo.length&&!await bclBak({why:'kind',rows:lo,loc:1}))throw {dev:1,wait:600e3};}
  if(diff.length&&!await bclBak(why==='ctx'?{why,rows:!pm.rr&&(!ow||ow===(GS.me&&GS.me.id))?recNoAmt(diff):diff}:{why,inst:JSON.parse(JSON.stringify(DB.inst||{})),blocks:JSON.parse(JSON.stringify(DB.blocks||[])),rows2:(pm.rr?diff:recNoAmt(diff)).filter(([k])=>k.startsWith('rec|'))},ow))throw {dev:1,wait:600e3};bkWipe(old,why);   // 보관하지 못하면 이 기기 자료를 바꾸지 않고 멈춤(10분 뒤 다시 — 전체 받기를 자주 되풀이하지 않게)
  if(tok!==BCL.tok)throw BCL_STALE;
  BCL.putN++;DB.inst={};DB.blocks=[];for(const [key,s] of F.srv)if(!s.del&&!key.startsWith('rec|'))bclPut(key,s);
  UNDO.length=0;REDO.length=0;bclSelFix();dbBump();
  BCL.srv=F.srv;BCL.needFull=0;for(const k of BCL.rk)recFill(k);for(const k of hid){recClr(k);BCL.recCh.add(k);}BCL.hid=new Set(hid);BCL.rest=bclRestSig();BCL.cur=F.cur;BCL.out=null;BCL.conf.clear();BCL.held.clear();BCL.n=Math.max(BCL.n||0,old&&old.n||0,DB.bcl&&DB.bcl.n||0)+1;DB.bcl={n:BCL.n};
  await bclDevSave();await bclPersist();bclPaint();
  const nh=diff.filter(([key,r])=>!(r&&key.startsWith('inst|')&&bclAuto(bclCore(r)))).length;   // 사람이 변경한 것만 셈(자동 배정뿐인 편 제외)
  if(why==='first')noticeMsg(nh?tL(`바차트 서버 저장을 시작했습니다. 이 기기의 바차트를 서버 자료로 맞췄습니다(이 기기에만 있던 변경 ${nh}건은 보관).`,`Server storage for the bar chart is on. This device now shows the server data (${nh} device-only changes were kept aside).`):tL('바차트 서버 저장을 시작했습니다.','Server storage for the bar chart is on.'),nh?1:0);
  else if(diff.length)noticeMsg(why==='ctx'?tL(`계정 또는 권한이 변경되어 보내지 않은 바차트 변경 ${diff.length}건을 보내지 않고 보관했습니다. 화면은 서버 자료로 맞췄습니다.`,`The account or permission changed, so ${diff.length} unsent bar chart changes were kept aside and not sent. The screen now shows the server data.`):tL(`이 기기의 바차트 자료가 변경되어 서버 자료로 다시 맞췄습니다(다른 부분 ${diff.length}건은 보관).`,`This device’s bar chart data was replaced, so it was matched to the server again (${diff.length} differences were kept aside).`),1);}
function bclStop(why){const was=BCL.on&&BCL.ready;BCL.on=0;BCL.ready=0;BCL.tok++;BCL.off=0;BCL.sig=null;BCL.why=why||'';clearTimeout(BCL.offT);
  if(was&&why==='off')noticeMsg(tL('바차트 서버 저장이 꺼졌습니다. 변경한 내용은 이 기기에 저장됩니다.','Server storage for the bar chart was turned off. Changes are saved on this device.'),1);
  else if(why==='perm'){BCL.permT=Date.now();if(!BCL.permN++)noticeMsg(tL('바차트를 볼 권한이 없어 서버 자료를 받지 않습니다.','You do not have permission to view the bar chart, so server data is not loaded.'),1);}   // 안내는 한 번, 다시 확인은 10분 뒤
  bclChip();}
/* ── 한 바퀴: 보내던 묶음 → 받기 → 보내기 ── */
const bclWr=r=>r.tb==='rec'?(BCL.up.has(r.kind)||recWr(r.kind,r.k)):!BCL.ro;
async function bclRun(){if(BCL.busy){BCL.again=1;return;}if(!BCL.on||!bclOwner())return;BCL.busy=1;BCL.again=0;const tok=BCL.tok;let pulled=0,sv=0;
  try{
    if(!BCL.ready)await bclBoot();
    if(BCL.aclQ&&Date.now()-BCL.aclT>=60e3){BCL.aclQ=0;BCL.aclT=Date.now();const r=await gApi('GET','bc/state');if(tok!==BCL.tok)throw BCL_STALE;if(r.ok&&r.acl!==BCL.ctx.acl){BCL.ready=0;await bclBoot();}}
    if(!bclSame()||(rvOn()?1:0)!==BCL.ctx.rvf){BCL.ready=0;await bclBoot();}   // 이 기기 자료가 통째로 바뀜(백업 가져오기 · 전체 초기화) → 서버 자료로 다시
    if(BKG.bp){BKG.bp=0;await bclPersist();}   // 예약 기록을 수정하기 전 값도 바로 적어 둠 — 연결이 끊긴 채 닫아도 다시 열었을 때 칸 단위로 합칠 수 있게
    if(BCL.out&&await bclSend(BCL.out)==='net')throw {net:1};
    await bsSync();
    if(BCL.needFull){const F=await bclFull();await bclApply([...F.srv].map(([key,s])=>({norm:{key,s}})),F.cur);BCL.needFull=0;BCL.needPull=1;await bclPersist();}   // 3.196.0까지의 기록에는 영업 기록이 없음 → 한 번 전체를 받아 채움
    if(BCL.needPull){const p=await bclPull();BCL.needPull=0;pulled=1;await bclApply(p.rows,p.cur);}
    await recKinds();recHeal();await bkKind();await bkSync();
    if(bclBlkIds()){clearTimeout(saveT);saveT=setTimeout(saveNow,300);}
    for(let i=0;i<60;i++){if(!bclSame())throw {swap:1};if(BCL.rkQ){await recKinds();await bkKind();}
      /* 화면 자료가 이 기기에 저장된 뒤에만 보냄(묶음마다 확인 — 응답을 기다리는 사이 편집할 수 있음). 먼저 보내고 기기가 꺼지면 다시 열었을 때 옛 값이 되돌아감 */
      if(saveT||SAVING){BCL.unsent=bclCnt(bclDiff(bclLocal()));if(BCL.unsent)bclKick(350);break;}
      if(SAVEBAD||BCL.putS<BCL.putN){const ok=await bclDevSave();if(tok!==BCL.tok)throw BCL_STALE;BCL.unsent=bclCnt(bclDiff(bclLocal()));if(!ok&&(BCL.unsent||BCL.putS<BCL.putN))throw {dev:1};if(!ok)break;i--;if(++sv>5){bclKick(350);break;}continue;}
      const A=bclDiff(bclLocal()),D=A.filter(bclWr);BCL.unsent=bclCnt(A);BCL.roN=A.length-D.length+(D.length||recWr('bkg')||BCL.up.has('bkg')?0:A.more||0);if(!D.length){BCL.mass=null;BCL.massOk=0;BCL.ask=0;break;}
      { const dels=D.filter(r=>r.del&&r.kind!=='bkg').length;let live=0;for(const [k,s] of BCL.srv)if(!s.del&&bclAct(k))live++;   // 대량 삭제(50건 넘고 서버 행의 절반 넘게)는 확인을 받은 뒤에만
        if((dels>50&&dels*2>live||BCL.ask&&dels)&&!BCL.massOk){BCL.mass={n:dels};break;}BCL.mass=null; }
      BCL.out={rid:bclRid(),rows:bclTake(D)};if(await bclPersist()===false){BCL.out=null;throw {dev:1};}const x=await bclSend(BCL.out);if(x==='net')throw {net:1};bclChip();if(i===59)BCL.again=1;}
    if(!BCL.unsent)BCL.cleanV=dbVer();
    BCL.off=0;BCL.offN=0;BCL.last=Date.now();BCL.note='';
  }catch(e){if(e===BCL_STALE||tok!==BCL.tok)return;
    if(e&&e.off){bclStop(e.perm?'perm':'off');return;}
    if(e&&e.swap){BCL.ready=0;BCL.again=1;}
    else if(e&&e.resync){BCL.ready=0;BCL.again=1;if((BCL.rsN=(BCL.rsN||0)+1)>3){BCL.again=0;BCL.off=1;}}
    else if(e&&e.dev){BCL.off=1;BCL.note='dev';BCL.needPull=1;BCL.wait=e.wait||0;}   // 이 기기에 저장하지 못함 → 보내지 않고 잠시 뒤 다시
    else if(e&&e.net){BCL.off=1;BCL.note='';if(!pulled)BCL.needPull=1;}
    else{BCL.off=1;BCL.note=String(e&&e.message||e);try{console.error('bcl',e);}catch(x){}}
  }finally{BCL.busy=0;if(tok===BCL.tok){if(!BCL.off)BCL.rsN=0;bclChip();
      if(BCL.again)setTimeout(bclRun,60);else if(!BCL.off&&BCL.ready&&BCL.needPull)bclKick(1200);   /* 내 저장 뒤의 순번까지 바로 받아 둠(편성 비교가 다음 동기화까지 기다리지 않게) */else if(BCL.off){clearTimeout(BCL.offT);BCL.offN++;BCL.holdT=BCL.wait?Date.now()+BCL.wait:0;BCL.offT=setTimeout(bclRun,BCL.wait||Math.min(60e3,3e3*Math.pow(2,Math.min(BCL.offN,5))));}}}}
/* 동기화 응답의 신호(없으면 꺼짐) · 편집 뒤 · 이 기기 저장 뒤에 부름 */
function bclSignal(s){if(!bclOwner()){if(BCL.on)bclStop('lost');return;}
  if(!s||!s.live){if(BCL.on)bclStop('off');return;}
  if(BCL.off&&BCL.note==='dev'&&Date.now()<BCL.holdT)return;
  if(!BCL.on&&BCL.why==='perm'&&Date.now()-BCL.permT<600e3)return;
  BCL.sig=s;if(!BCL.on){BCL.on=1;BCL.ready=0;BCL.why='';}
  if(BCL.ctx&&BCL.ready&&s.gen!==BCL.ctx.gen)BCL.ready=0;
  if(BCL.ready&&s.seq!==BCL.cur.seq)BCL.needPull=1;
  if(BCL.ready&&Number.isInteger(s.base)&&s.base!==BS.sv){BS.sv=s.base;BS.need=1;BS.holdT=0;}   // 새 스케줄 · 기재 기준
  if(BCL.ready&&typeof s.rk==='string'&&s.rk!==BCL.rkS){BCL.rkS=s.rk;BCL.rkQ=1;}   // 함께 사용하는 영업 기록 종류가 바뀜
  if(BCL.ready&&!BCL.rkQ&&!BKG.want.size&&!BCL.needPull&&!BCL.out&&!BCL.off&&!bsDue()&&BCL.cleanV===dbVer())return;   // 받을 것 · 보낼 것 없음
  bclRun();}
/* 회사 설정(권한 포함)이 바뀌었다는 동기화 응답 뒤 권한을 다시 확인(1분에 한 번까지). 권한이 줄어든 화면도 — 매출 권한이 없어지면 화면에 받아 둔 금액을 지워야 함 */
let bclAT=0;function bclAcl(){if(!BCL.on&&BCL.why==='perm'){if(Date.now()-BCL.permT>60e3)BCL.permT=0;return;}if(!BCL.on||!BCL.ready)return;
  BCL.aclQ=1;clearTimeout(bclAT);bclAT=setTimeout(bclRun,Math.max(100,60e3-(Date.now()-BCL.aclT)+50));}
let bclKT=0;function bclKick(ms){if(!BCL.on||BCL.off&&BCL.note==='dev'&&Date.now()<BCL.holdT)return;clearTimeout(bclKT);bclKT=setTimeout(bclRun,ms==null?900:ms);}
try{window.addEventListener('online',()=>{if(BCL.on){BCL.offN=0;bclRun();}});}catch(e){}
/* ── 선택(충돌 · 보류 · 대량 삭제) ── */
async function bclResolve(key,how){if(key.startsWith('rec|bkg|')){await bkPick(key,how);BCL.putN++;BCL.cleanV=-1;dbBump();bclPaint();return bclResEnd(how);}{const m=recPair(key);if(m){BCL.conf.delete(m);BCL.held.delete(m);if(how==='theirs')bclPut(m,BCL.srv.get(m)||{rv:0,del:1,c:''});}}const s=BCL.srv.get(key)||{rv:0,del:1,c:''};BCL.conf.delete(key);BCL.held.delete(key);BCL.cleanV=-1;
  if(how==='theirs'){bclPut(key,s);bclUndoFix([[key,s]]);bclSelFix();dbBump();bclPaint();}
  bclChip();return bclResEnd(how);}
/* 선택한 결과: 이 기기 저장 → 확인 항목 해제 기록 순서(중간에 꺼지면 확인 항목이 그대로 남아 다시 선택) */
async function bclResEnd(how){if(how!=='theirs')await bclDevSave();await bclPersist();bclKick(50);bclChip();}
async function bclResolveAll(how){for(const k of [...BCL.conf.keys(),...BCL.held.keys()])if(k.startsWith('rec|bkg|')){await bkPick(k,how);BCL.putN++;}const ks=[...new Set([...BCL.conf.keys(),...BCL.held.keys()].flatMap(k=>[k,recPair(k)]).filter(Boolean))];if(how==='theirs'){const ch=ks.map(k=>[k,BCL.srv.get(k)||{rv:0,del:1,c:''}]);for(const [k,s] of ch)bclPut(k,s);bclUndoFix(ch);bclSelFix();dbBump();bclPaint();}
  BCL.conf.clear();BCL.held.clear();BCL.cleanV=-1;bclChip();return bclResEnd(how);}
function bclMass(go){if(!BCL.mass)return;BCL.cleanV=-1;if(go){BCL.massOk=1;BCL.mass=null;}else{const L=bclLocal(),ch=[];for(const [key,s] of BCL.srv)if(!s.del&&!L.has(key)&&bclAct(key))ch.push([key,s]);for(const [key,s] of ch)bclPut(key,s);bclUndoFix(ch);dbBump();clearTimeout(saveT);saveT=setTimeout(saveNow,300);BCL.mass=null;bclPaint();}
  bclKick(50);bclChip();}
const bclStat=()=>({on:!!BCL.on,ready:!!BCL.ready,off:!!BCL.off,ro:!!BCL.ro,roN:BCL.roN,unsent:BCL.unsent,conf:BCL.conf.size,held:BCL.held.size,mass:BCL.mass?BCL.mass.n:0,seq:BCL.cur.seq,last:BCL.last,why:BCL.why,note:BCL.note});
function bclChip(){{const o=bsOn();if(o!==BS.ui){BS.ui=o;try{teamUI();}catch(e){}}}   // 공유 폴더 기준 칸의 안내 · 단추
  const el=$('bclChip');if(!el)return;const S=bclStat(),n=S.conf+S.held+(S.mass?1:0)+bsWarn(),bt=!n&&!S.off&&S.ready&&!S.unsent?bsChipT():'';el.hidden=!S.on;if(!S.on)return;
  const d=S.last?new Date(S.last):null,hmm=d?`${pad(d.getHours())}:${pad(d.getMinutes())}`:'';
  el.textContent=n?tL(`확인 필요 ${n}건`,`${n} to review`):S.off&&S.note==='dev'?tL(`이 기기에 저장하지 못함${S.unsent?` · 대기 ${S.unsent}건`:''}`,`Not saved on this device${S.unsent?` · ${S.unsent} waiting`:''}`):S.off?tL(`서버 연결 끊김${S.unsent?` · 대기 ${S.unsent}건`:''}`,`Offline${S.unsent?` · ${S.unsent} waiting`:''}`):!S.ready?tL('서버 자료 받는 중','Loading server data'):S.roN&&S.roN===S.unsent?tL(`저장 권한 없음 · ${S.unsent}건`,`Read only · ${S.unsent}`):S.unsent?tL(`서버로 보내는 중 ${S.unsent}건`,`Sending ${S.unsent}`):bt?bt:tL(`서버 저장됨${hmm?' '+hmm:''}`,`Saved to server${hmm?' '+hmm:''}`);
  el.classList.toggle('warn',!!(n||bt||S.off||S.roN));el.disabled=false;el.title=tL('바차트 서버 저장 상태','Bar chart server storage status');if($('bclDlgL')&&!$('mgDlg').hidden)bclDlgDraw();}
function bclSide(key,mine){const L=bclLocal(),x=L.get(key),s=BCL.srv.get(key);if(key.startsWith('rec|bkg|'))return bkSide(key,mine);if(key.startsWith('rec|')){const c=mine?x&&x.c:s&&!s.del&&s.c;return c?recFlat(c,recKey(key)[0]):null;}const i=key.indexOf('|'),tb=key.slice(0,i),k=key.slice(i+1);
  const row=mine?(x?x.r:null):(s&&!s.del?(tb==='block'?Object.assign({tb},(([kind,tail,st,e,body])=>({kind,tail,s:st,e,body}))(JSON.parse(s.c))):Object.assign({tb},(([d1,stn,t0,body])=>({d1,stn,t0,body}))(JSON.parse(s.c)))):null);
  if(!row)return null;const f=bcsFlat(row);delete f.fr;delete f.to;if(tb==='inst'){delete f.d1;delete f.stn;}return f;}
/* 보내지 않고 보관한 자료(이 기기 · 이 계정) → 행 목록 [키, 행 또는 null(삭제)] · 자동 배정뿐인 편과 지금 서버 값과 같은 행은 뺌 */
function bclBakRows(b){const M=[];if(b.rows)for(const [k,r] of b.rows)M.push([k,r]);else{const I=DB.inst,K=DB.blocks;try{DB.inst=b.inst||{};DB.blocks=b.blocks||[];for(const [k,x] of bclLocal())M.push([k,x.r]);}finally{DB.inst=I;DB.blocks=K;}for(let i=M.length-1;i>=0;i--)if(M[i][0].startsWith('rec|'))M.splice(i,1);for(const x of b.rows2||[])M.push(x);}
  return M.filter(([k,r])=>!k.startsWith('rec|bkg|')||BCL.rk.has('bkg')&&recWr('bkg')&&r&&bkBakDf(r)).filter(([k])=>k.startsWith('rec|bkg|')||bclAct(k)&&(!k.startsWith('rec|')||recWr(...recKey(k)))).filter(([k,r])=>{if(k.startsWith('rec|bkg|'))return true;const s=BCL.srv.get(k),c=r?bclCore(r):null,sc=s&&!s.del?s.c:null;return c!==sc&&!(r&&k.startsWith('inst|')&&bclAuto(c));});}
const bclMyBak=async()=>((await bclKv('bak'))||[]).filter(b=>b.uid===(GS.me&&GS.me.id));
/* 보관한 변경을 화면에 다시 넣고 「확인 필요」로 표시 — 서버에는 한 건씩 「내 변경 저장」을 선택한 것만 저장 */
async function bclBakPut(t){if(!bclLive()||BCL.busy)return;const b=(await bclMyBak()).find(x=>x.t===t);if(!b)return;const R=bclBakRows(b);if(await bclPersist()===false){noticeMsg(tL('이 기기에 저장하지 못해 보관한 변경을 그대로 유지했습니다.','Could not save on this device, so the kept changes were left in place.'),1);return;}
  {const bk=R.filter(([k])=>k.startsWith('rec|bkg|')).map(x=>x[1]);if(bk.length)try{await bkBakPut(bk);}catch(e){noticeMsg(tL('서버 자료를 받지 못했습니다. 잠시 후 다시 시도해 주세요.','Could not load server data. Please try again shortly.'),1);return;}}
  for(const [k,r] of R){if(k.startsWith('rec|bkg|'))continue;const i=k.indexOf('|'),id=k.slice(i+1);bclPut(k,r?{rv:0,del:0,c:bclCore(r),m:r.tb==='rec'?[r.body._u,r.body._by]:undefined}:{rv:0,del:1,c:''});if(!BCL.srv.has(k))BCL.srv.set(k,{rv:0,del:1,c:''});BCL.conf.set(k,1);BCL.held.delete(k);}
  bclSelFix();dbBump();BCL.cleanV=-1;await bclPersist(1);const ok=await bclDevSave();if(ok)await bclBakDel(t);bclPaint();bclChip();bclDlgDraw();   // 확인 항목 표시 → 이 기기 저장 → 저장된 것을 확인한 뒤에만 보관본 삭제(중간에 꺼져도 보관본이 남음)
  if(!ok)noticeMsg(tL('이 기기에 저장하지 못해 보관한 변경을 그대로 유지했습니다.','Could not save on this device, so the kept changes were left in place.'),1);}
async function bclBakDel(t){const a0=await bclKv('bak');if(a0===undefined)return;const a=(a0||[]).filter(b=>!(b.t===t&&b.uid===(GS.me&&GS.me.id)));await bclKv('bak',a);}
async function bclBakDraw(){const el=$('bclDlgB');if(!el)return;const A=(await bclMyBak()).map(b=>({b,n:bclBakRows(b).length})).filter(x=>!x.b.loc||x.n);if(!$('bclDlgB'))return;
  el.innerHTML=A.length?`<h4>${tL('이 기기에 보관한 변경','Changes kept on this device')}</h4><ul class="bcldl">${A.reverse().map(({b,n})=>{const d=new Date(b.t);return `<li><p>${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())} · ${b.why==='ctx'?tL('계정 또는 권한이 변경될 때 보내지 않은 변경','Not sent when the account or permission changed'):b.why==='kind'?tL('함께 사용하기 전 이 기기의 영업 기록','Sales records on this device before sharing started'):b.why==='dev'?tL('이 기기의 자료를 교체하기 전 내용','Before this device’s data was replaced'):tL('서버 저장을 시작하기 전 이 기기의 내용','This device before server storage started')} · ${n?tL(`서버와 다른 행 ${n}건`,`${n} rows differ from the server`):tL('서버와 다른 내용 없음','No differences')}</p><div class="bclbt">${n?`<button type="button" class="btn sm" data-bclb="put" data-t="${b.t}">${tL('불러와서 확인','Load and review')}</button>`:''}<button type="button" class="btn sm" data-bclb="del" data-t="${b.t}">${tL('삭제','Delete')}</button></div></li>`;}).join('')}</ul>`:'';}
function bclDlgDraw(){const el=$('bclDlgL');if(!el)return;const rows=[],N=BCL.conf.size+BCL.held.size;
  {const S=bclStat(),h=$('bclDlgS');if(h)h.innerHTML=`<p class="msg">${S.off&&S.note==='dev'?tL('이 기기에 저장하지 못해 서버로 보내지 않고 기다립니다. 브라우저 저장 공간을 확인해 주세요. 저장되면 자동으로 이어서 보냅니다.','This device could not save the data, so nothing is sent to the server for now. Check the browser storage space. Sending resumes automatically once the data is saved.'):S.off?tL(`서버에 연결하지 못했습니다. 변경한 내용은 이 기기에 저장되며, 연결되면 자동으로 보냅니다${S.unsent?`(대기 ${S.unsent}건)`:''}.`,`Not connected to the server. Changes are saved on this device and sent when the connection returns${S.unsent?` (${S.unsent} waiting)`:''}.`):S.roN?tL('일부 자료를 변경할 권한이 없어 변경한 내용은 서버에 저장되지 않습니다.','You do not have permission to change some of this data, so those changes are not saved to the server.'):tL('편별 변경(시각 · 결항 · 기재)과 정비 · 예비 블록은 회사 서버에 저장되며 다른 직원의 화면에도 표시됩니다.','Flight changes (time, cancellation, aircraft) and maintenance or spare blocks are saved to the company server and shown to other staff.')+(BCL.rk.has('bkg')?'':' '+tL('예약 기록은 이 기기에 저장됩니다.','Bookings are saved on this device.'))}</p>`;}
  if(N>3)rows.push(`<li><p>${tL(`확인할 항목 ${N}건을 한 번에 처리할 수 있습니다.`,`You can handle all ${N} items at once.`)}</p><div class="bclbt"><button type="button" class="btn sm" data-bcla="theirs">${tL('모두 서버 값 사용','Use all server values')}</button><button type="button" class="btn sm" data-bcla="mine">${tL('모두 내 변경 저장','Save all my changes')}</button></div></li>`);
  const cmp=key=>{const A=bclSide(key,1),B=bclSide(key,0),ks=[...new Set([...Object.keys(A||{}),...Object.keys(B||{})])].filter(k=>mkcStable(A&&A[k]!==undefined?A[k]:null)!==mkcStable(B&&B[k]!==undefined?B[k]:null));
    const col=(o,del)=>o?ks.map(k=>key.startsWith('rec|bkg|')?`${esc(bkFn(k))} <b data-noi18n>${esc(recVal('bkg','',o[k]))}</b>`:key.startsWith('rec|')?`${esc(recFn(k,recKey(key)[0]))} <b data-noi18n>${esc(recVal(recKey(key)[0],k,o[k]))}</b>`:`${esc((BCS_F[k]||[k,k])[SDL.lang==='en'?1:0])} <b data-noi18n>${esc(bcsVal(k,o[k]))}</b>`).join(' · ')||tL('같음','Same'):del;
    return `<div class="bclcmp"><div><span>${tL('내 변경','My change')}</span>${col(A,tL('삭제','Deleted'))}</div><div><span>${tL('서버 값','Server value')}</span>${col(B,tL('삭제됨','Deleted'))}</div></div>`;};
  if(BCL.mass)rows.push(`<li><p>${tL(`바차트 행 ${BCL.mass.n}건을 삭제하는 변경입니다. 서버에서도 삭제하시겠습니까?`,`This change deletes ${BCL.mass.n} bar chart rows. Delete them on the server as well?`)}</p><div class="bclbt"><button type="button" class="btn sm" data-bclm="0">${tL('서버 값으로 복원','Restore server values')}</button><button type="button" class="btn sm" data-bclm="1">${tL('삭제 진행','Delete')}</button></div></li>`);
  for(const key of [...BCL.conf.keys()].slice(0,50))rows.push(`<li><p>${key.startsWith('rec|')?recLabel(key):bcsLabel(key)} — ${tL('내 변경과 서버 값이 다릅니다.','Your change differs from the server value.')}</p>${cmp(key)}<div class="bclbt"><button type="button" class="btn sm" data-bclr="theirs" data-k="${esc(key)}">${tL('서버 값 사용','Use server value')}</button><button type="button" class="btn sm" data-bclr="mine" data-k="${esc(key)}">${tL('내 변경 저장','Save my change')}</button></div></li>`);
  for(const [key,msg] of [...BCL.held].slice(0,50))rows.push(`<li><p>${key.startsWith('rec|')?recLabel(key):bcsLabel(key)} — ${esc(msg)}</p>${cmp(key)}<div class="bclbt"><button type="button" class="btn sm" data-bclr="theirs" data-k="${esc(key)}">${tL('서버 값 사용','Use server value')}</button><button type="button" class="btn sm" data-bclr="mine" data-k="${esc(key)}">${tL('다시 보내기','Send again')}</button></div></li>`);
  el.innerHTML=rows.length?rows.join(''):`<li><p>${tL('확인할 항목이 없습니다.','Nothing to review.')}</p></li>`;}
function bclDlg(){msgDlg(tL('바차트 서버 저장','Bar chart server storage'),`<div class="bclwrap"><div id="bclDlgS"></div><ul class="bcldl" id="bclDlgL"></ul><div id="bclDlgM"></div><div id="bclDlgR"></div><div id="bclDlgB"></div></div>`,el=>{RKB.msg=RKB.busy?RKB.msg:'';recDraw();bclDlgDraw();bclBakDraw();bsDraw();
  el.firstElementChild.addEventListener('click',async e=>{const t=e.target.closest('[data-bclr],[data-bclm],[data-bcla],[data-bclb],[data-bsb],[data-rkb]');if(!t)return;if(t.dataset.rkb){await recBtn(t);return;}
    if(t.dataset.bsb){await bsBtn(t);return;}
    if(t.dataset.bclb){const x=+t.dataset.t;if(t.dataset.bclb==='put')await bclBakPut(x);else if(await ask(tL('보관한 변경을 삭제하시겠습니까? 복원할 수 없습니다.','Delete these kept changes? This cannot be undone.')))await bclBakDel(x);bclBakDraw();return;}
    if(t.dataset.bcla){const mine=t.dataset.bcla==='mine';if(mine&&!await ask(tL('모든 항목을 내 변경으로 저장하시겠습니까? 다른 사용자의 변경을 덮어씁니다.','Save all items with your changes? This overwrites other users’ changes.')))return;await bclResolveAll(t.dataset.bcla);bclDlgDraw();return;}
    if(t.dataset.bclm!=null)bclMass(t.dataset.bclm==='1');else await bclResolve(t.dataset.k,t.dataset.bclr);bclDlgDraw();});});}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#bclChip');if(t&&!t.disabled)bclDlg();});
/* ── 편성 비교(서버 일감) ── */
const bclRestSig=()=>{try{const t=JSON.stringify([BS.sv?0:DB.pats,(typeof chxList==='function'&&!BCL.rk.has('chx')?chxList():[]).map(x=>[x.id,x.kind,x.fn,x.fr,x.to,x.dep,x.arr,x.ef,x.et,x.dow,x.ty,x.fp||'',x.fcc?1:0])]);let h=0x811c9dc5;for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);return t.length+':'+(h>>>0).toString(36);}catch(e){return '';}};
const bclSettled=()=>bclLive()&&!BCL.busy&&!BCL.off&&!BCL.out&&!BCL.unsent&&!BCL.conf.size&&!BCL.held.size&&!BCL.mass&&!BCL.needPull&&!!BCL.sig&&BCL.sig.seq===BCL.cur.seq&&bsClean();
/* 보낼 것 · 받을 것이 없는 상태까지 맞춤(최대 6초). 못 맞추면 false */
async function bclSettle(seq){for(let i=0;i<30;i++){if(!bclLive())return false;if(seq!=null&&BCL.cur.seq<seq)BCL.needPull=1;
    if(!BCL.busy&&!BCL.off&&!BCL.out&&!BCL.conf.size&&!BCL.held.size&&!BCL.mass&&!BCL.needPull&&!bclDiff(bclLocal()).length&&(seq==null||BCL.cur.seq>=seq)&&bsClean())return true;
    if(!bsClean()&&!bsDue()&&!BCL.busy)return false;   // 등록하지 않은 기준 변경 · 선택 대기
    if(BCL.conf.size||BCL.held.size||BCL.mass||BCL.roN)return false;if(!BCL.busy)bclRun();await new Promise(r=>setTimeout(r,200));}return false;}
/* 비교 시작: 서버와 맞춘 뒤 일감 임대. manual = 「다시 맞춰 보기」(일감이 없어도 전체 다시). 반환 = { tab, jobs, obs } 또는 null(지금은 비교하지 않음) · {err} */
async function bclCmpBegin(manual){if(!await bclSettle())return manual?{err:tL('보내지 못했거나 확인이 필요한 바차트 변경이 있어','there are bar chart changes that are unsent or need review, so')}:null;
  if(manual){const n=await gApi('POST','bc/cmp/need',{});if(!n.ok)return {err:tL('편성 비교를 요청하지 못해','the comparison could not be requested, so')};}
  const r=await gApi('POST','bc/cmp/lease',{tab:TABID});if(!r.ok){if(r.status===403)BCL.cmpT=Date.now()+600e3;   /* 서버가 편성 권한이 없다고 답함 → 10분 동안 다시 맡으려 하지 않음 */return manual?{err:tL('편성 비교를 맡지 못해','the comparison could not be started, so')}:null;}
  if(!r.jobs||!r.jobs.length)return null;
  if(Number.isInteger(r.base)&&r.base!==BS.sv){BS.sv=r.base;BS.need=1;BS.holdT=0;}   // 일감이 생긴 기준 판까지 받은 뒤에만 계산(완료할 때 서버가 판을 다시 확인)
  if(!await bclSettle(r.seq))return manual?{err:tL('최신 바차트를 받지 못해','the latest bar chart could not be loaded, so')}:null;
  BCL.lease=1;return {tab:TABID,jobs:r.jobs,seq:r.seq,base:BS.sv,obs:Object.assign({},BCL.obs)};}
/* 계산하는 사이 시즌 · 공항 · 기재 등 기준을 변경했거나 새 판이 등록됐으면 그 결과는 저장하지 않음 */
const bclBaseOk=LV=>LV.base===BS.sv&&bsClean();
const bclCmpBody=(LV,res)=>({tab:LV.tab,jobs:LV.jobs,base:LV.base||0,res_h:String(res||'').slice(0,80),obs:LV.obs});
/* 알림에 변경이 없는 비교의 일감 완료. 반환 = 성공 여부 */
async function bclCmpDone(LV,res){const r=await gApi('POST','bc/cmp/done',{bc:bclCmpBody(LV,res)});if(r.ok)bclCmpOk();return !!r.ok;}
function bclCmpOk(){BCL.lease=0;BCL.obs={n:0,unsent:0,behind:0};if(BCL.sig)BCL.sig.cmp=0;}
/* 5초 주기(승무원 편성의 감시 주기에서 부름): ① 기기 자동 비교가 저장했을 시점을 관찰만 ② 서버에 없는 자료(패턴 · 부정기편)를 변경했으면 전체 다시 일감 ③ 기다리는 일감이 있으면 맡을 수 있는지 → true면 비교 실행 */
async function bclCmpTick(edited){const now=Date.now();
  if(edited){if(!bclSettled()){BCL.obs.n++;if(BCL.unsent||BCL.out||BCL.conf.size||BCL.held.size)BCL.obs.unsent++;else BCL.obs.behind++;}
    const g=bclRestSig();if(BCL.rest==null)BCL.rest=g;else if(g&&g!==BCL.rest)BCL.restQ=1;}
  else if(BCL.rest==null)BCL.rest=bclRestSig();
  if(BCL.restQ&&now-BCL.restT>=30e3){BCL.restT=now;const g=bclRestSig(),r=await gApi('POST','bc/cmp/need',{});   // 요청이 실패하면 성공할 때까지 30초마다 다시(권한 없음은 그만둠)
    if(r.ok){BCL.rest=g;BCL.restQ=0;if(BCL.sig)BCL.sig.cmp=(BCL.sig.cmp||0)+1;}else if(r.status===403)BCL.restQ=0;}
  if(window.__bcEditT&&now-window.__bcEditT<30e3)return false;   // 이 기기에서 편집하는 동안은 기다림(마지막 편집 30초 뒤 — 기기 자동 비교와 같은 기준)
  if(BCL.sig&&CW.alFail&&!(BCL.sig.cmp>0||BCL.lease)&&now-BCL.cmpT>=30e3&&CW.cfg&&cwCan('plan')&&bclSettled()){const r=await gApi('POST','bc/cmp/need',{});if(r.ok)BCL.sig.cmp=1;else BCL.cmpT=now;}   // 「다시 맞춰 보기」가 일감을 맡기 전에 실패했으면 전체 다시 일감을 만들어 재시도
  if(!BCL.sig||!(BCL.sig.cmp>0||BCL.lease)||now-BCL.cmpT<(CW.alFail?30e3:10e3))return false;   // 맡은 일감을 끝내지 못했으면(조회 · 저장 실패) 같은 화면이 다시
  if(!CW.cfg){if(now-BCL.cfgT<300e3)return false;BCL.cfgT=now;const c=await gApi('GET','crew/cfg');if(!c.ok)return false;CW.cfg=c;}
  if(!cwCan('plan')||!bclSettled())return false;BCL.cmpT=now;return true;}
window.__bcl={bclPaint,bclCmpTick,bclBaseOk,BCL,bclStat,bclRun,bclKv,bclResolve,bclMass,bclSignal,bclSettle,bclDlg,bclLive};
