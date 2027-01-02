/* ══════════ 3.196.0 A6 — 스케줄 · 기재 기준(시즌 · 공항 · 기재 · 편 패턴 · 운항 설정)을 서버에서 함께 사용 ══════════
   바차트 서버 저장이 켜진 회사에서만 동작. 서버에 등록된 기준이 없으면(판 0) 전처럼 기기마다 자기 기준을 사용.
   ① 등록: 운항 관리 권한(4단계 · 전사)만. 자동으로 올리지 않고 「변경 내용 등록」을 눌렀을 때만 새 판이 됨(이전 판 번호가 맞아야 함).
   ② 받기: 동기화 신호의 판 번호가 다르면 받아 확인(조각 · 전체 해시 · 형식) 뒤 반영.
      이 기기에서 변경한 것이 없으면 그대로 반영 · 있으면 항목마다 3방향으로 합침(m3) · 같은 칸을 서로 다르게 변경했으면 반영하지 않고 선택 대기.
   ③ 이 기기가 마지막으로 반영한 판은 DB.bsv {co, v}, 그 내용은 IndexedDB sd-bcl의 base(최근 3판). 교체한 이 기기의 기준은 bbak(최근 3건)에 보관.
   ④ 등록하지 않은 변경이 있거나 최신 판을 받지 않은 화면은 편성 비교를 맡지 않음(회사 기준과 다른 자료로 알림을 만들지 않게) */
const BSK=['seasons','stn','tails','pats','cfg'],BS={sv:0,bw:0,need:0,holdT:0,busy:0,anc:null,av:-1,meta:null,conf:null,err:'',ui:false,ed:null,edV:-1};
const bsOn=()=>typeof bclLive==='function'&&bclLive()&&BS.sv>0;
const bsDue=()=>!!BS.need&&!BS.busy&&Date.now()>=BS.holdT;
const bsCopy=x=>JSON.parse(JSON.stringify(x));
/* 비교 · 보관용 모양: 기준 5가지만, 빠진 설정은 기본값으로 채움(프로그램 판이 달라 생긴 새 설정 칸을 변경으로 보지 않게) */
function bsNorm(d){const o={};for(const k of BSK)o[k]=bsCopy(d[k]||(k==='stn'||k==='cfg'?{}:[]));for(const c in o.stn)if(o.stn[c]&&o.stn[c].tmp)delete o.stn[c];   /* 부정기편 기록에서 가져온 표시용 공항(3.197.0) */const c=defaultDB().cfg;for(const k in c)if(PO(c[k]))o.cfg[k]=Object.assign({},bsCopy(c[k]),o.cfg[k]);o.schV=d.schV||0;o.seq=d.seq||0;return o;}
const bsLocal=()=>bsNorm(DB);
function bsValid(d){const L=a=>Array.isArray(a)&&a.length>0&&a.every(x=>PO(x)&&typeof x.id==='string'&&x.id)&&new Set(a.map(x=>x.id)).size===a.length;
  return PO(d)&&L(d.seasons)&&L(d.tails)&&L(d.pats)&&PO(d.stn)&&Object.keys(d.stn).length>0&&Object.values(d.stn).every(PO)&&PO(d.cfg)&&d.pats.every(p=>typeof p.fn==='string'&&typeof p.fr==='string'&&typeof p.to==='string'&&typeof p.dow==='string'&&Number.isFinite(p.dep)&&Number.isFinite(p.arr));}
/* 항목별 차이 수: { seasons:[추가, 변경, 삭제], … , n } */
function bsDiff(a,b){const R={n:0};for(const k of BSK){const M=x=>new Map(Array.isArray(x)?x.map(e=>[e.id,mkcStable(e)]):Object.keys(x||{}).map(i=>[i,mkcStable(x[i])])),A=M(a[k]),B=M(b[k]),c=[0,0,0];
    for(const [i,v] of B)if(!A.has(i))c[0]++;else if(A.get(i)!==v)c[1]++;for(const i of A.keys())if(!B.has(i))c[2]++;R[k]=c;R.n+=c[0]+c[1]+c[2];}return R;}
/* 마지막으로 반영한 판과 지금 화면의 차이(변경이 없으면 n 0 · 비교할 판이 없으면 null) */
function bsEdits(){if(!BS.anc)return null;if(BS.edV===dbVer()&&BS.ed)return BS.ed;BS.ed=bsDiff(BS.anc,bsLocal());BS.edV=dbVer();return BS.ed;}
const bsClean=()=>BS.sv===0||(!BS.need&&!BS.conf&&!BS.busy&&!!BS.anc&&BS.av===BS.sv&&bsEdits().n===0);
const bsVer=()=>DB.bsv&&BCL.ctx&&DB.bsv.co===BCL.ctx.co&&Number.isInteger(DB.bsv.v)?DB.bsv.v:0;
async function bsAnc(v){const a=await bclKv('base');const x=(Array.isArray(a)?a:[]).find(x=>x.co===BCL.ctx.co&&x.v===v);return x?bsNorm(x.data):null;}
async function bsKeep(v,data){const a=(await bclKv('base'))||[],o=a.filter(x=>x.co===BCL.ctx.co&&x.v!==v).slice(-2);o.push({co:BCL.ctx.co,v,t:Date.now(),data});return await bclKv('base',o)===true;}
/* 보관(계정마다 최근 3건). uid = 그 변경을 한 계정, data를 주지 않으면 지금 화면 */
async function bsBak(data,uid){const id=uid||GS.me&&GS.me.id,a0=await bclKv('bbak');if(a0===undefined)return false;const a=a0||[];a.push({t:Date.now(),uid:id,co:BCL.ctx.co,data:data||bsLocal()});while(a.filter(x=>x.uid===id).length>3)a.splice(a.findIndex(x=>x.uid===id),1);while(a.length>12)a.shift();return await bclKv('bbak',a)===true;}
const bsU8=t=>{const b=atob(t),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
const bsHash=async u=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',u)),v=>v.toString(16).padStart(2,'0')).join('');
const bsZip=async(u,S)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
/* 서버의 지금 판을 받음. 받는 사이 새 판이 등록되면 처음부터 다시 */
async function bsGet(){const tok=BCL.tok;for(let again=0;again<3;again++){const m=await gApi('GET','bc/base');if(tok!==BCL.tok)throw BCL_STALE;if(!m.ok)throw bclErr(m);if(!m.base_v)return {v:0};
    const P=[];let n=0,moved=0;for(let i=0;i<m.n;i++){const r=await gApi('GET','bc/base?i='+i);if(tok!==BCL.tok)throw BCL_STALE;if(!r.ok){if(r.status===400){moved=1;break;}throw bclErr(r);}
      if(r.base_v!==m.base_v){moved=1;break;}const u=bsU8(r.body);if(await bsHash(u)!==r.hash)throw {bad:1};P.push(u);n+=u.length;}
    if(moved)continue;if(n!==m.bytes)throw {bad:1};const z=new Uint8Array(n);let o=0;for(const u of P){z.set(u,o);o+=u.length;}if(await bsHash(z)!==m.hash)throw {bad:1};
    let d=null;try{d=JSON.parse(new TextDecoder().decode(await bsZip(z,new DecompressionStream('gzip'))));}catch(e){throw {bad:1};}
    if(!bsValid(d))throw {bad:1};return {v:m.base_v,data:d,t:m.t,by:m.by||''};}throw {net:1};}
/* 화면 자료를 새 기준으로 교체. srv = 서버 판의 내용(다음 비교의 기준점). L = data를 구할 때의 화면 자료 — 기다리는 사이에 편집했으면 교체하지 않고 false(부른 쪽이 지금 자료로 다시 구함) */
async function bsPut(data,G,mg,L){const tok=BCL.tok,srv=bsNorm(G.data);await bclIdle();if(tok!==BCL.tok)throw BCL_STALE;await bsKeep(G.v,srv);if(tok!==BCL.tok)throw BCL_STALE;
  if(data&&bsDiff(L,bsLocal()).n)return false;
  if(data){for(const k of BSK)DB[k]=bsCopy(data[k]);DB.schV=Math.max(DB.schV||0,data.schV||0);DB.seq=Math.max(DB.seq||0,data.seq||0);recStn();}
  DB.bsv={co:BCL.ctx.co,v:G.v,uid:GS.me&&GS.me.id};BS.anc=srv;BS.av=G.v;BS.meta={t:G.t,by:G.by};BS.conf=null;BS.ed=null;dbBump();if(typeof bclRestSig==='function')BCL.rest=bclRestSig();
  if(data){swap=null;bclSelFix();if(mg&&M3MAP.size)m3Remap();try{fillSelects();fillPickers();renderCfg();renderPats();}catch(e){}}
  await bclDevSave();if(data)bclPaint();return true;}
function bsMerge(a,l,s){M3SEQ=Math.max(DB.seq||0,s.seq||0,seqSeen());M3REN=0;M3MAP.clear();const o={schV:Math.max(l.schV||0,s.schV||0)};let c=0;for(const k of BSK){M3KEY=k;const r=m3(a[k],l[k],s[k],0);c+=r.c;o[k]=r.v;}M3KEY='';o.seq=M3SEQ;return {data:o,c};}
/* 한 바퀴(bclRun)에서 부름. 기준을 받지 못해도 편별 변경의 저장 · 받기는 계속함 */
async function bsSync(){if(!bsDue())return;const tok=BCL.tok;
  try{
    if(BS.sv===0){BS.need=0;BS.anc=null;BS.av=0;BS.conf=null;return;}
    const v0=bsVer();if(!BS.anc||BS.av!==v0){BS.anc=v0?await bsAnc(v0):null;BS.av=BS.anc?v0:-1;BS.ed=null;if(tok!==BCL.tok)throw BCL_STALE;}
    const ow=v0&&DB.bsv.uid&&DB.bsv.uid!==GS.me.id?DB.bsv.uid:'';   // 다른 계정이 쓰던 기준 자료
    if(!ow&&v0===BS.sv&&BS.anc){BS.need=0;BS.err='';return;}
    if(!ow&&BS.conf&&BS.conf.G.v===BS.sv){BS.need=0;return;}
    const G=v0===BS.sv&&BS.anc?{v:v0,data:BS.anc}:await bsGet();if(tok!==BCL.tok)throw BCL_STALE;BS.sv=G.v;if(!G.v){BS.need=0;return;}
    const S=bsNorm(G.data),A=BS.anc;let done=0;
    for(let i=0;i<8&&!done;i++){const L=bsLocal();   // 편집과 겹치면 지금 자료로 다시 구함
      if(ow&&A&&!bsDiff(A,L).n||!v0&&!bsDiff(S,L).n||!ow&&!bsDiff(S,L).n)done=await bsPut(bsDiff(S,L).n?S:null,G,0,L);
      else if(ow){if(!await bsBak(L,ow))throw {dev:1};   // 앞 계정의 등록하지 않은 변경은 그 계정의 보관본으로 옮기고 서버 기준으로
        done=await bsPut(S,G,0,L);if(done)noticeMsg(tL('다른 계정에서 등록하지 않은 스케줄 · 기재 변경은 그 계정에 보관하고 서버 기준으로 맞췄습니다.','Unregistered schedule and aircraft changes from another account were kept aside for that account, and the screen now matches the server baseline.'),1);}
      else if(v0===G.v)done=await bsPut(null,G);   // 비교 기준점만 없어졌던 것 → 다시 채움(이 기기의 변경은 그대로)
      else if(!v0){if(!await bsBak(L))throw {dev:1};done=await bsPut(S,G,0,L);if(done)noticeMsg(tL('스케줄 · 기재 기준을 회사 서버 자료로 맞췄습니다. 이 기기의 이전 기준은 보관했습니다.','The schedule and aircraft baseline now matches the company server. The previous baseline on this device was kept aside.'),1);}
      else if(A&&!bsDiff(A,L).n){done=await bsPut(S,G,0,L);if(done)noticeMsg(tL('새로 등록된 스케줄 · 기재 기준을 반영했습니다.','The newly registered schedule and aircraft baseline is now applied.'));}
      else{const M=A?bsMerge(A,L,S):null;if(M&&!M.c){done=await bsPut(M.data,G,1,L);if(done)noticeMsg(tL('새로 등록된 스케줄 · 기재 기준을 반영했습니다. 이 기기에서 등록하지 않은 변경은 그대로 유지됩니다.','The newly registered schedule and aircraft baseline is now applied. Your unregistered changes were kept.'));}
        else{BS.conf={G,n:M?M.c:0};done=1;}}}   // 합친 결과는 선택할 때 다시 구함(기다리는 사이에도 편집할 수 있음)
    if(!done){BS.holdT=Date.now()+5e3;return;}   // 계속 편집 중 → 잠시 뒤 다시
    BS.need=0;BS.err='';
  }catch(e){if(e===BCL_STALE||tok!==BCL.tok)throw BCL_STALE;BS.err=e&&e.bad?'bad':e&&e.dev?'dev':'net';BS.holdT=Date.now()+(BS.err==='net'?60e3:600e3);if(!e||!(e.net||e.bad||e.dev||e.status))try{console.error('bs',e);}catch(x){}}}
/* 선택: srv = 서버 기준 사용(이 기기의 기준은 보관) · mine = 내 변경 유지 */
async function bsPick(how){if(BS.busy||!bsOn())return;BS.busy=1;try{const C=BS.conf,G=C?C.G:{v:BS.av,data:BS.anc,t:BS.meta&&BS.meta.t,by:BS.meta&&BS.meta.by};if(!G.data)return;
    for(let i=0;i<8;i++){const L=bsLocal();if(how==='srv'){if(!await bsBak(L)){noticeMsg(tL('이 기기에 저장하지 못해 기준을 변경하지 않았습니다.','Could not save on this device, so the baseline was not changed.'),1);return;}if(await bsPut(bsNorm(G.data),G,0,L))break;}
      else{if(!C)break;const A=BS.anc,M=A?bsMerge(A,L,bsNorm(G.data)):null;if(await bsPut(M?M.data:null,G,1,L))break;}}
  }catch(e){if(e!==BCL_STALE)try{console.error('bs',e);}catch(x){}}finally{BS.busy=0;bclKick(50);bclChip();}}
const bsNm=k=>k==='seasons'?tL('시즌','Seasons'):k==='stn'?tL('공항','Airports'):k==='tails'?tL('기재','Aircraft'):tL('스케줄','Schedule rows');
function bsSay(D){const o=[];for(const k of BSK){const [a,c,d]=D[k];if(!(a+c+d))continue;if(k==='cfg'){o.push(tL('운항 설정 변경','settings changed'));continue;}
    const p=[a?tL(`추가 ${a}`,`${a} added`):'',c?tL(`변경 ${c}`,`${c} changed`):'',d?tL(`삭제 ${d}`,`${d} removed`):''].filter(Boolean).join(' · ');o.push(bsNm(k)+' '+p);}return o.join(' / ');}
/* 등록하면 연결이 없어지는 자료: 기준에 없는 편의 앞으로의 변경 · 기준에 없는 기재의 블록 */
function bsOrphan(){const t0=today(),ok=new Set(DB.tails.map(t=>t.id)),F=new Map();for(const p of allPats())F.set(p.fn+'|'+p.fr,1);let f=0;for(const k in DB.inst){const a=k.split('|'),fr=a.pop(),d=a.pop();if(d>=t0&&!F.has(a.join('|')+'|'+fr))f++;}return {f,b:(DB.blocks||[]).filter(b=>!ok.has(b.tail)).length};}
async function bsPublish(){if(BS.busy||!bclLive()||!BS.bw)return;if(BS.need||BS.conf||BS.sv&&BS.av!==BS.sv){noticeMsg(tL('서버의 최신 기준을 먼저 확인해 주세요.','Review the latest baseline on the server first.'),1);return;}
  const D=BS.sv?bsEdits():null;if(D&&!D.n)return;const O=bsOrphan(),w=[O.f?tL(`기준에 없는 편의 변경 ${O.f}건`,`${O.f} changes on flights not in the baseline`):'',O.b?tL(`기준에 없는 기재의 블록 ${O.b}건`,`${O.b} blocks on aircraft not in the baseline`):''].filter(Boolean).join(' · ');
  if(!await ask((D?tL(`변경 내용(${bsSay(D)})을 전 직원의 스케줄 · 기재 기준으로 등록하시겠습니까?`,`Register these changes (${bsSay(D)}) as the baseline for everyone?`):tL(`이 기기의 스케줄 ${DB.pats.length}건 · 기재 ${DB.tails.length}대를 전 직원의 기준으로 등록하시겠습니까?`,`Register this device’s ${DB.pats.length} schedule rows and ${DB.tails.length} aircraft as the baseline for everyone?`))+(w?'\n'+tL(`확인: ${w}`,`Check: ${w}`):'')))return;
  if(BS.busy||!bclLive()||BS.need||BS.conf)return;BS.busy=1;bsDraw(tL('등록하는 중입니다.','Registering.'));let msg='';
  try{for(let i=0;BCL.busy&&i<60;i++)await new Promise(r=>setTimeout(r,250));const tok=BCL.tok,prev=BS.sv,snap=bsLocal();if(!bsValid(snap)){msg=tL('기준 자료의 형식이 올바르지 않아 등록하지 못했습니다. 비어 있는 항목이 없는지 확인해 주세요.','The baseline is not valid, so it was not registered. Check for empty items.');return;}
    const z=await bsZip(new TextEncoder().encode(JSON.stringify(snap)),new CompressionStream('gzip')),SZ=44000,n=Math.ceil(z.length/SZ),q=async(op,b)=>{let r=null;for(let t=0;t<3;t++){r=await gApi('POST','bc/pub/'+op,b);if(tok!==BCL.tok)throw BCL_STALE;if(r.ok||!bclErr(r).net)return r;await new Promise(x=>setTimeout(x,800*(t+1)));}return r;};
    let r=await q('start',{prev_v:prev,n,bytes:z.length,hash:await bsHash(z)});const id=r.id;for(let i=0;r.ok&&i<n;i++){const u=z.slice(i*SZ,(i+1)*SZ);r=await q('part',{id,i,hash:await bsHash(u),body:b64(u)});}
    if(r.ok)r=await q('done',{id});
    if(!r.ok){if(r.status===409){BS.need=1;BS.holdT=0;const m=await gApi('GET','bc/state');if(m.ok&&Number.isInteger(m.base_v))BS.sv=m.base_v;msg=tL('서버의 기준이 변경되었습니다. 최신 기준을 받은 후 다시 확인해 주세요.','The baseline on the server has changed. Check again after the latest one is loaded.');}
      else msg=(SDL.lang!=='en'&&r.err)||tL('등록하지 못했습니다. 잠시 후 다시 시도해 주세요.','Could not register. Please try again shortly.');return;}
    BS.sv=r.base_v;await bsPut(null,{v:r.base_v,data:snap,t:Date.now(),by:GS.me&&GS.me.nm||''});msg=tL(`전 직원의 기준으로 등록했습니다(${r.base_v}판). 다른 직원의 화면에는 다음 동기화 때 반영됩니다.`,`Registered as the baseline for everyone (version ${r.base_v}). Other screens update at the next sync.`);
  }catch(e){if(e!==BCL_STALE)try{console.error('bs',e);}catch(x){}msg=msg||tL('등록하지 못했습니다. 잠시 후 다시 시도해 주세요.','Could not register. Please try again shortly.');}
  finally{BS.busy=0;bclKick(50);bclChip();bsDraw(msg);}}
/* 상태 표시에 더할 글: 선택 대기는 확인 필요 건수에 포함, 등록하지 않은 변경은 등록 권한이 있을 때만 */
const bsWarn=()=>BS.conf?1:0;
const bsChipT=()=>{if(!bsOn()||!BS.bw||BS.conf)return '';const D=bsEdits();return D&&D.n?tL('기준 변경 미등록','Baseline changes not registered'):'';};
async function bsDraw(note){const el=$('bclDlgM');if(!el||!bclLive())return;const A=((await bclKv('bbak'))||[]).filter(b=>b.uid===(GS.me&&GS.me.id)&&b.co===BCL.ctx.co),B=$('bclDlgM');if(!B||!BCL.ctx)return;
  const T=t=>{const d=new Date(t);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;},b=(k,t,x)=>`<button type="button" class="btn sm" data-bsb="${k}"${x||''}${BS.busy?' disabled':''}>${t}</button>`,rows=[];
  if(!BS.sv)rows.push(`<li><p>${tL('서버에 등록된 기준이 없어 기기마다 각자의 스케줄 · 기재를 사용합니다.','No baseline is registered on the server, so each device uses its own schedule and aircraft.')}</p>${BS.bw?`<div class="bclbt">${b('pub',tL('이 기기의 기준 등록','Register this device’s baseline'))}</div>`:''}</li>`);
  else if(BS.err&&BS.need)rows.push(`<li><p>${BS.err==='bad'?tL('서버의 기준 자료를 읽지 못했습니다. 운항 관리 담당자가 기준을 다시 등록해야 합니다.','The baseline on the server could not be read. The flight operations manager needs to register it again.'):BS.err==='dev'?tL('이 기기에 저장하지 못해 새 기준을 반영하지 않았습니다. 브라우저 저장 공간을 확인해 주세요.','This device could not save the data, so the new baseline was not applied. Check the browser storage space.'):tL('새 기준을 받지 못했습니다. 잠시 후 자동으로 다시 받습니다.','The new baseline could not be loaded. It will be retried automatically.')}</p></li>`);
  else if(BS.conf)rows.push(`<li><p>${tL(`새 기준(${BS.conf.G.v}판${BS.conf.G.by?' · '+esc(BS.conf.G.by):''})이 등록되었습니다. 이 기기에서 등록하지 않은 변경과 겹치는 부분이 있어 선택이 필요합니다.`,`A new baseline (version ${BS.conf.G.v}${BS.conf.G.by?' · '+esc(BS.conf.G.by):''}) was registered. It overlaps with unregistered changes on this device.`)}</p><div class="bclbt">${b('srv',tL('서버 기준 사용','Use the server baseline'))}${b('mine',tL('내 변경 유지','Keep my changes'))}</div></li>`);
  else{const D=bsEdits(),m=BS.meta;rows.push(`<li><p>${tL(`회사 서버의 기준 ${BS.sv}판을 사용 중입니다.`,`Using baseline version ${BS.sv} from the company server.`)}${m&&m.t?` <span class="note">${T(m.t)}${m.by?' · '+esc(m.by):''}</span>`:''}</p></li>`);
    if(D&&D.n)rows.push(`<li><p>${tL(`이 기기에만 있는 변경: ${bsSay(D)}`,`Only on this device: ${bsSay(D)}`)}${BS.bw?'':' — '+tL('기준은 운항 관리 권한이 있는 직원만 등록할 수 있습니다.','Only staff with flight operations management permission can register the baseline.')}</p><div class="bclbt">${b('srv',tL('서버 기준 사용','Use the server baseline'))}${BS.bw?b('pub',tL('변경 내용 등록','Register changes')):''}</div></li>`);}
  for(const x of A.slice().reverse())rows.push(`<li><p>${T(x.t)} · ${tL('교체하기 전 이 기기의 기준','This device’s baseline before it was replaced')} · ${tL(`스케줄 ${x.data.pats.length}건 · 기재 ${x.data.tails.length}대`,`${x.data.pats.length} schedule rows · ${x.data.tails.length} aircraft`)}</p><div class="bclbt">${b('put',tL('불러오기','Load'),` data-t="${x.t}"`)}${b('del',tL('삭제','Delete'),` data-t="${x.t}"`)}</div></li>`);
  B.innerHTML=`<h4>${tL('스케줄 · 기재 기준','Schedule and aircraft baseline')}</h4>${note?`<p class="msg">${esc(note)}</p>`:''}<ul class="bcldl">${rows.join('')}</ul>`;}
async function bsBtn(t){const k=t.dataset.bsb,x=+t.dataset.t;if(k==='pub')return bsPublish();
  if(k==='srv'){if(await ask(tL('서버의 기준을 사용하시겠습니까? 이 기기의 기준은 보관됩니다.','Use the server baseline? This device’s baseline is kept aside.')))await bsPick('srv');}
  else if(k==='mine')await bsPick('mine');
  else if(k==='del'){if(!await ask(tL('보관한 기준을 삭제하시겠습니까? 복원할 수 없습니다.','Delete the kept baseline? This cannot be undone.')))return;const a=await bclKv('bbak');if(a)await bclKv('bbak',a.filter(b=>b.t!==x));}
  else if(k==='put'){if(BS.conf||BS.need||BS.busy)return bsDraw(tL('서버의 최신 기준을 먼저 확인해 주세요.','Review the latest baseline on the server first.'));
    if(!await ask(tL('보관한 기준을 이 기기에 불러오시겠습니까? 등록하기 전까지 다른 직원에게는 반영되지 않습니다.','Load the kept baseline on this device? Others are not affected until it is registered.')))return;
    const b=((await bclKv('bbak'))||[]).find(b=>b.t===x&&b.uid===(GS.me&&GS.me.id));if(b&&BS.anc&&!BS.busy){BS.busy=1;try{for(let i=0;i<8;i++){const L=bsLocal();if(bsDiff(BS.anc,L).n&&!await bsBak(L))break;   // 지금의 등록하지 않은 변경도 보관한 뒤 교체
          if(await bsPut(bsNorm(b.data),{v:BS.av,data:BS.anc,t:BS.meta&&BS.meta.t,by:BS.meta&&BS.meta.by},0,L))break;}}catch(e){}finally{BS.busy=0;}}}
  bclChip();bsDraw();}
window.__bs={BS,bsOn,bsClean,bsEdits,bsSync,bsPublish,bsPick,bsDraw,bsLocal,bsDiff};
