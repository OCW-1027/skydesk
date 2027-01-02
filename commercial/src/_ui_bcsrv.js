/* ══════════ 3.144.0 A6 2단계 — 바차트 서버 저장 어댑터(메이커 시험) ══════════
   폴더 경로(hubSync)는 그대로 두고, 서버 경로만 따로: 상태(admin/bc) · 올리기(bc/save, 10줄 · 55,000바이트씩, 요청 번호 rid) · 이어 받기(bc/pull, 끝 순번 고정).
   서버에서 받은 행은 이 기기 바차트에 넣지 않고 비교에만 사용(시험 수입). 회사 · 계정이 바뀌면 진행 중 응답은 버림(BCS.tok).
   3.145.0(3단계 준비): ① 캐시가 없거나 변경 기록이 정리된 뒤에는 전체 받기(bc/full)로 지금 상태를 받고 이어 받기로 마무리 ② 로그아웃 · 계정 · 권한이 바뀌면 이 기기의 낡은 비교 캐시를 지움
   ③ 비교 결과에서 행을 선택해 올림(다름 · 이 기기에만 — 기본은 모두 선택, 「차이 보기」는 bc/rows로 서버 값을 그때 받아 칸별로 비교) */
const BCS={busy:0,tok:0,last:null};
const bcsMsg=t=>{const m=$('bcsMsg');if(m)m.textContent=t;};
const bcsOwner=()=>!TABOFF&&!POP&&lgSrv()&&GS.me?.mk&&!window.SD_DEMO?GS.me.id:'';
// 토큰을 먼저 폐기한다. 같은 계정의 잠긴 탭과 분리 창은 캐시를 공유한다.
function bcsForget(){
  BCS.kept='';BCS.epoch=(BCS.epoch||0)+1;
  return bcsPurge('');
}
function bcsShow(){
  const b=$('bcsBox');if(!b)return;
  const id=bcsOwner();b.hidden=!id;
  const account=GS.me?.mk?GS.me.id:'';
  if(BCS.account&&BCS.account!==account)BCS.clean=bcsForget();
  else if(!account&&GS.me&&BCS.session!==GS.me.id&&!window.SD_DEMO){
    const who=GS.me.id,epoch=BCS.epoch;
    if(bcsMark())BCS.clean=bcsForget();
    else BCS.clean=Promise.resolve().then(async()=>{
      // 목록을 조회할 수 없는 구형 브라우저에서도 전용 비교 DB만 정리한다.
      const list=typeof indexedDB.databases==='function'?await indexedDB.databases():null;
      if(BCS.epoch!==epoch||GS.me?.id!==who||GS.me.mk)return;
      if(list){if(list.some(x=>x.name==='sd-bcs-index'))return bcsForget();return;}
      // open으로 없는 저장소를 새로 만들지 않는다.
      return new Promise(resolve=>{
        const q=indexedDB.deleteDatabase('sd-bcs-index');
        q.onsuccess=q.onerror=q.onblocked=()=>resolve(0);
      });
    }).catch(()=>0);
  }
  BCS.account=account;BCS.session=GS.me?.id;
  if(BCS.owner!==id){
    BCS.owner=id;BCS.tok++;BCS.busy=0;$('bcsBox').removeAttribute('aria-busy');BCS.last=null;BCS.ctx='';BCS.proof=null;BCS.pick=null;
    $('bcsOut').textContent='';bcsMsg('');BCS.st=null;BCS.need=1;
  }
  if(id&&BCS.need&&b.offsetParent){BCS.need=0;bcsState();}   // 설정 화면을 열면 지금 상태를 한 번 받음
}
function bcsCheck(tok){
  bcsShow();
  if(tok!==BCS.tok||!BCS.owner)throw Error('stale');
}
async function bcsContext(tok){
  const r=await gApi('GET','admin/bc');bcsCheck(tok);
  if(!r.ok||!r.on||!r.match||r.uid!==BCS.owner)throw Error((SDL.lang!=='en'&&r.err)||tL('계정과 회사 설정을 확인해 주세요.','Check account and company.'));
  const ctx=JSON.stringify([r.company,r.uid,r.gen]),was=BCS.ctx;
  if(!r.acl)throw Error(tL('서버를 업데이트해 주세요.','Update the server.'));
  const invalid=!!BCS.pick&&(BCS.mark!==r.acl||was!==ctx);
  if(BCS.mark!==r.acl||was!==ctx){BCS.proof=null;BCS.pick=null;}
  BCS.ctx=ctx;BCS.mark=r.acl;BCS.last=null;
  { const keep=JSON.stringify([ctx,r.acl,1]);if(BCS.kept!==keep){BCS.kept=keep;await bcsPurge(keep);bcsCheck(tok);} }   // 회사 · 세대 · 권한이 다른 옛 캐시 정리
  if(invalid)throw Error(tL('비교 기준이 변경되었습니다. 다시 비교해 주세요.','Comparison context changed. Compare again.'));
  if(was&&was!==ctx)throw Error(tL('회사가 변경되었습니다. 비교부터 다시 해 주세요.','Company changed. Compare again.'));
  return ctx;
}
// 같은 편명·출발이라도 시즌과 적용일, 요일이 다를 수 있다.
function bcsTo(fn,fr,d){
  if(!bcsTo.m||bcsTo.v!==dbVer()){
    bcsTo.m=new Map();bcsTo.v=dbVer();
    const seasons=new Map(DB.seasons.map(s=>[s.id,s]));
    for(const p of allPats()){
      const k=p.fn+'|'+p.fr,span=p.sn==='*'?{}:seasons.get(p.sn);
      if(!span)continue;
      if(!bcsTo.m.has(k))bcsTo.m.set(k,[]);
      bcsTo.m.get(k).push({p,span});
    }
  }
  const dow=isoDow(dnum(d));
  const hit=(bcsTo.m.get(fn+'|'+fr)||[]).filter(({p,span})=>
    (!span.from||span.from<=d)&&(!span.to||span.to>=d)&&(!p.ef||p.ef<=d)&&(!p.et||p.et>=d)&&p.dow.includes(dow));
  return hit.length===1?hit[0].p.to:'';
}
/* 이 기기 자료 → 서버 행(키 → 행). inst 키 = 편명|날짜|출발 */
function bcsLocal(){const M=new Map();
  for(const k in DB.inst){const v=DB.inst[k];if(!v)continue;const a=k.split('|'),fr=a.pop(),d=a.pop(),fn=a.join('|');if(!fn||!/^\d{4}-\d{2}-\d{2}$/.test(d||'')||!fr)continue;
    const body=Object.assign({},v,{fr,to:bcsTo(fn,fr,d)||v.to||''});M.set('inst|'+k,{tb:'inst',k,d1:d,stn:fr,t0:String(v.t0||''),body});}
  for(const b of DB.blocks||[]){if(!b||!b.id||!b.tail||!Number.isInteger(b.s)||!Number.isInteger(b.e)||!(b.s<b.e))continue;const {id,tail,s,e,kind,...rest}=b;M.set('block|'+id,{tb:'block',k:id,kind:String(kind||'blk').slice(0,20),tail:String(tail).slice(0,12),s,e,body:rest});}
  return M;}
// A6 시험 수입. 서버 행 본문 없이 키·판·삭제 여부·비교용 지문과 커서를 한 레코드로 보관.
async function bcsHash(row){
  const data=row.tb==='block'?[row.kind,row.tail,row.s,row.e,row.body]:[row.d1,row.stn,row.t0,row.body];
  const bytes=new TextEncoder().encode(mkcStable(JSON.parse(JSON.stringify(data))));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
}
function bcsCache(key,value){
  const epoch=BCS.epoch;
  if(value){bcsMark(1);if(!bcsMark())return Promise.resolve(null);}
  return new Promise(resolve=>{
    const q=indexedDB.open('sd-bcs-index',1);
    q.onupgradeneeded=()=>q.result.createObjectStore('snap');
    q.onerror=q.onblocked=()=>resolve(null);
    q.onsuccess=()=>{
      const db=q.result;let tx;
      try{
        tx=db.transaction('snap',value===undefined?'readonly':'readwrite');
        const s=tx.objectStore('snap'),read=s.get(key);
        tx.oncomplete=()=>{if(value&&epoch===BCS.epoch)bcsMark(1);resolve(value===undefined?read.result:true);};
        tx.onabort=()=>resolve(null);
        read.onsuccess=()=>{
          if(value===undefined||epoch!==BCS.epoch)return;
          const a=read.result;
          if(!value)s.delete(key);
          else if(!a||!(a.rows instanceof Map)||!(a.seq>value.seq||a.seq===value.seq&&a.ord>value.ord))s.put(value,key);
        };
      }catch{resolve(null);}
      finally{db.close();}
    };
  }).catch(()=>null);
}
/* 이 기기에 비교 캐시를 만든 적이 있는지(localStorage 표시) — 만든 적 없는 기기에서는 정리하려고 저장소를 열지 않음 */
const bcsMark=v=>{try{if(v===undefined)return localStorage.getItem('sdBcsC')==='1';if(v)localStorage.setItem('sdBcsC','1');else localStorage.removeItem('sdBcsC');}catch(e){}return false;};
/* 이 기기의 비교 캐시 정리 — keep 키만 남김(''면 모두). 실패해도 비교 · 올리기는 계속(캐시는 다음에 다시 만듦) */
function bcsPurge(keep){
  const epoch=BCS.epoch;
  return new Promise(resolve=>{
    let q;try{q=indexedDB.open('sd-bcs-index',1);}catch{return resolve(0);}
    q.onupgradeneeded=()=>q.result.createObjectStore('snap');
    q.onerror=q.onblocked=()=>resolve(0);
    q.onsuccess=()=>{
      const db=q.result;let n=0;
      try{
        const tx=db.transaction('snap','readwrite'),s=tx.objectStore('snap'),ks=s.getAllKeys();
        ks.onsuccess=()=>{for(const k of ks.result||[])if(k!==keep){s.delete(k);n++;}};
        tx.oncomplete=()=>{if(!keep&&epoch===BCS.epoch)bcsMark(0);resolve(n);};tx.onabort=()=>resolve(0);
      }catch{resolve(0);}
      finally{db.close();}
    };
  }).catch(()=>0);
}
/* 전체 받기: 지금 서버 행(키 · 판 · 삭제 표식 · 지문)과 이어 받기 시작 위치. 받는 도중 기준이 바뀌면 한 번만 처음부터 */
// 서버의 SQLite BINARY 키 순서와 같은 UTF-8 바이트 순으로 비교한다.
function bcsAdvance(old,next){
  try{
    const b=JSON.parse(next),e=new TextEncoder();
    if(!Array.isArray(b)||![0,1,2].includes(b[0])||b.length!==(b[0]===2?4:2)||
       b.slice(1).some((s,i)=>typeof s!=='string'||(!s&&i!==2)||s.length>120))return false;
    if(!old)return true;
    const a=JSON.parse(old);
    if(a[0]!==b[0])return b[0]>a[0];
    for(let i=1;i<b.length;i++){
      const x=e.encode(a[i]),y=e.encode(b[i]);
      for(let j=0;j<Math.min(x.length,y.length);j++)if(x[j]!==y[j])return y[j]>x[j];
      if(x.length!==y.length)return y.length>x.length;
    }
  }catch{}
  return false;
}
const bcsCursorOK=x=>Number.isSafeInteger(x.seq)&&x.seq>=0&&Number.isSafeInteger(x.ord)&&
  (x.seq===0?x.ord===-1:x.ord>=0&&x.ord<=10);
async function bcsFull(tok,ctx,acl,gen){
  for(let tries=0;tries<2;tries++){
    const S=new Map();let r=null,again=false;
    for(;;){
      bcsCheck(tok);
      const q=new URLSearchParams({ctx,lim:'500'});
      if(r)for(const [k,v] of Object.entries({gen,end:r.end,acl,after:r.after}))q.set(k,v);
      const x=await gApi('GET','bc/full?'+q);bcsCheck(tok);
      if(!x.ok){
        if(x.resync&&r&&!tries&&x.gen===gen&&x.acl===acl){again=true;break;}
        throw Error((SDL.lang!=='en'&&x.err)||tL('서버 자료를 받지 못했습니다. 다시 비교해 주세요.','Could not load server data. Compare again.'));
      }
      if(!Array.isArray(x.rows)||x.gen!==gen||x.acl!==acl||!Number.isSafeInteger(x.end)||x.end<0||typeof x.done!=='boolean'||(r&&x.end!==r.end)||
         (x.done?x.seq!==x.end||!bcsCursorOK(x):typeof x.after!=='string'||!bcsAdvance(r?.after,x.after)))
        throw Error(tL('권한 또는 이어 받기 위치가 변경되었습니다. 다시 비교해 주세요.','Access or cursor changed. Compare again.'));
      for(const w of x.rows){
        if(w.tb!=='inst'&&w.tb!=='block')continue;
        S.set(w.tb+'|'+w.key[1],{rv:w.rv,del:w.del,h:w.del?'':await bcsHash({...w.d,tb:w.tb})});
      }
      bcsCheck(tok);r=x;
      bcsMsg(tL(`서버 자료 받는 중… ${S.size.toLocaleString()}행`,`Receiving server data… ${S.size.toLocaleString()} rows`));
      if(x.done)return {S,prev:{seq:x.seq,ord:x.ord}};
    }
    if(!again)break;
  }
  throw Error(tL('서버 자료가 계속 변경되어 받지 못했습니다. 잠시 후 다시 비교해 주세요.','Server data kept changing. Compare again shortly.'));
}
async function bcsPullAll(tok,ctx){
  const acl=BCS.mark,gen=JSON.parse(ctx)[2],key=JSON.stringify([ctx,acl,1]);
  let snap=await bcsCache(key),reset=false;
  if(!(snap?.rows instanceof Map)||!bcsCursorOK(snap))snap=null;
  let S=snap?.rows||new Map(),prev=snap,end=null;
  if(!snap)({S,prev}=await bcsFull(tok,ctx,acl,gen));   // 캐시 없음 → 변경 기록 전체가 아니라 지금 상태부터
  for(;;){
    bcsCheck(tok);
    const q=new URLSearchParams({ctx,lim:'500'});
    if(prev)for(const [k,v] of Object.entries({gen,seq:prev.seq,ord:prev.ord,acl}))q.set(k,v);
    if(end!==null)q.set('end',end);
    const r=await gApi('GET','bc/pull?'+q);bcsCheck(tok);
    if(!r.ok){
      if(r.resync&&prev&&!reset&&r.acl===acl&&r.gen===gen){   // 캐시 위치의 변경 기록이 정리됨 등 → 전체 받기로 한 번만 다시
        await bcsCache(key,null);({S,prev}=await bcsFull(tok,ctx,acl,gen));end=null;reset=true;continue;
      }
      throw Error((SDL.lang!=='en'&&r.err)||tL('이력 기준을 확인한 후 다시 비교해 주세요.','Check the history baseline and compare again.'));
    }
    if(!Array.isArray(r.rows)||r.gen!==gen||r.acl!==acl||!Number.isSafeInteger(r.end)||
       (end!==null&&end!==r.end)||!bcsCursorOK(r)||typeof r.done!=='boolean'||r.seq>r.end||
       // 완료 표식은 전체 받기에서만 발급한다. 변경이 없으면 그대로 돌아올 수 있다.
       (r.ord===10&&(!r.done||r.rows.length||r.seq!==prev?.seq||prev.ord!==10))||
       (prev&&(r.seq<prev.seq||r.seq===prev.seq&&(r.ord<prev.ord||!r.done&&r.ord===prev.ord)))||
       (!prev&&!r.done&&!r.seq)||(r.done&&r.seq!==r.end))
      throw Error(tL('권한 또는 이어 받기 위치가 변경되었습니다. 다시 비교해 주세요.','Access or cursor changed. Compare again.'));
    end=r.end;prev={seq:r.seq,ord:r.ord};
    for(const x of r.rows){
      if(x.tb!=='inst'&&x.tb!=='block')continue;
      const id=x.tb+'|'+x.key[1];
      if(x.gone)S.delete(id);
      else S.set(id,{rv:x.rv,del:x.del,h:x.del?'':await bcsHash({...x.d,tb:x.tb})});
    }
    bcsCheck(tok);
    bcsMsg(tL(`서버 자료 받는 중… ${S.size.toLocaleString()}행`,`Receiving server data… ${S.size.toLocaleString()} rows`));
    if(r.done){
      const done={...prev,rows:S};
      await bcsCache(key,done);bcsCheck(tok);
      return {S,key,done,acl};
    }
  }
}
// 비교 화면에서 확인한 서버 판과 기기 내용이 둘 다 같을 때만 기존 행을 변경한다.
function bcsProof(key,s,h){return JSON.stringify([key,s.rv,s.del,h]);}

const bcsRid=()=>crypto.randomUUID();
async function bcsUp(strict){
  bcsShow();if(!BCS.owner||BCS.busy)return;if(typeof bclLive==='function'&&BCL.on){bcsMsg(tL('전 직원 적용 중에는 변경이 자동으로 서버에 저장되므로 따로 올리지 않습니다.','While server storage is in use, changes are saved automatically. There is no need to upload.'));return;}
  // 선택한 행은 비교 때 목록에 있던 행에만 적용. 「선택한 행 업로드」는 비교 뒤 기기 자료가 바뀌었으면 멈춤
  const compared=BCS.last,listed=compared?.all;
  if(strict&&(!BCS.pick||!listed||dbVer()!==BCS.last.ver)){BCS.pick=null;BCS.proof=null;BCS.last=null;$('bcsOut').innerHTML='';bcsMsg(tL('비교한 후 이 기기 자료가 변경되었습니다. 다시 비교해 주세요.','Local data changed after the comparison. Compare again.'));return;}
  BCS.busy=1;$('bcsBox').setAttribute('aria-busy','true');
  const tok=++BCS.tok,out=$('bcsOut');out.innerHTML='';
  try{
    const ctx=await bcsContext(tok),{S,key:cacheKey,done,acl}=await bcsPullAll(tok,ctx),L=structuredClone(bcsLocal()),send=[];
    bcsCheck(tok);
    const proof=BCS.proof,pick=BCS.pick,hashes=new Map(),version=dbVer();
    BCS.proof=null;BCS.pick=null;
    if(strict&&(!pick||version!==compared.ver))throw Error(tL('기기 자료가 변경되었습니다. 다시 비교해 주세요.','Local data changed. Compare again.'));
    let changed=0,skipped=0;
    for(const [key,row] of L){
      const s=S.get(key),h=await bcsHash(row);hashes.set(key,h);
      if(s&&!s.del&&s.h===h)continue;
      if(pick&&(strict||listed?.has(key))&&!pick.has(key)){skipped++;continue;}   // 비교 화면에서 선택하지 않은 행은 그대로 둠(비교 뒤 새로 생긴 행은 종전대로)
      if(s){
        if(!proof?.has(bcsProof(key,s,h)))throw Error(tL('서버와 다른 행이 있습니다. 먼저 서버 자료와 비교해 주세요.','Server rows differ. Compare before uploading.'));
        changed++;
      }
      send.push({...row,rv:s?s.rv:0});
    }
    bcsCheck(tok);
    if(changed&&!window.confirm(tL(`총 ${send.length}행 중 서버 ${changed}행을 변경하고 ${send.length-changed}행을 추가합니다. 삭제된 행은 복원됩니다. 계속하시겠습니까?`,`Upload ${send.length} rows (${changed} replacements, ${send.length-changed} additions)? Deleted rows will be restored.`))){
      bcsMsg(tL('취소했습니다.','Cancelled.'));return;
    }
    let n=0,part=[],rid=bcsRid();const bad=[],utf=new TextEncoder();
    const size=rows=>utf.encode(JSON.stringify({ctx,acl,rid,rows})).length;
    const flush=async()=>{
      if(!part.length)return;
      bcsCheck(tok);
      if(dbVer()!==version)throw Error(tL('기기 자료가 변경되었습니다. 다시 비교해 주세요.','Local data changed. Compare again.'));
      const rows=part;part=[];
      const r=await gApi('POST','bc/save',{ctx,acl,rid,rows});bcsCheck(tok);
      if(!r.ok){
        const reason=(SDL.lang!=='en'&&r.err)||tL('결과 미확인','Unconfirmed');
        out.innerHTML='<table class="slt">'+rows.map(x=>`<tr><td>${esc(x.k)}</td><td>${esc(reason)}</td></tr>`).join('')+'</table>';
        throw Error(tL(`중단 · 확인된 저장 ${n}행 · 나머지는 비교 후 재시도해 주세요. `,`Stopped. ${n} confirmed. Compare before retrying. `)+reason);
      }
      if(!Array.isArray(r.rows)||rows.length!==r.rows.length||
         !Number.isSafeInteger(r.seq)||r.rows.some((x,i)=>x.tb!==rows[i].tb||x.k!==rows[i].k||x.rv!==r.seq))
        throw Error(tL('저장 응답을 확인하지 못했습니다. 다시 비교해 주세요.','Unconfirmed save. Compare again.'));
      // 내 요청의 연속 순번만 전진. 중간에 다른 쓰기가 있으면 그 직전부터 다음 pull에서 받는다.
      if(r.seq===done.seq+1){
        for(const row of rows){
          const k=row.tb+'|'+row.k;
          S.set(k,{rv:r.seq,del:0,h:hashes.get(k)});
        }
        done.seq=r.seq;done.ord=rows.length-1;
      }
      rid=bcsRid();n+=rows.length;
    };
    for(const row of send){
      if(part.length>=10||size([...part,row])>55000)await flush();
      if(size([row])>55000){bad.push([row.k,tL('행이 너무 큽니다','Row too large')]);continue;}
      part.push(row);bcsMsg(tL(`업로드 중… ${n.toLocaleString()} / ${send.length.toLocaleString()}행`,`Uploading… ${n.toLocaleString()} / ${send.length.toLocaleString()} rows`));
    }
    await flush();bcsCheck(tok);
    if(n){await bcsCache(cacheKey,done);bcsCheck(tok);}
    bcsMsg(tL(`업로드 완료 — 이 기기 ${L.size.toLocaleString()}행 중 변경된 ${send.length.toLocaleString()}행, 저장 ${n.toLocaleString()} · 실패 ${bad.length}${skipped?` · 선택하지 않아 그대로 둔 ${skipped.toLocaleString()}행`:''}`,`Upload done — ${send.length.toLocaleString()} of ${L.size.toLocaleString()} rows changed, saved ${n.toLocaleString()} · failed ${bad.length}${skipped?` · ${skipped.toLocaleString()} left unselected`:''}`));
    if(bad.length)out.innerHTML=`<table class="slt"><tr><th>${tL('키','Key')}</th><th>${tL('이유','Reason')}</th></tr>${bad.slice(0,30).map(([k,e])=>`<tr><td class="mono">${esc(k)}</td><td class="l">${esc(e)}</td></tr>`).join('')}</table>`;}
  catch(e){if(e.message!=='stale')bcsMsg(e.message||tL('올리지 못했습니다.','Upload failed.'));}finally{if(tok===BCS.tok){BCS.busy=0;$('bcsBox').removeAttribute('aria-busy');}}}
async function bcsCmp(){bcsShow();if(!BCS.owner||BCS.busy)return;BCS.proof=null;BCS.pick=null;BCS.busy=1;$('bcsBox').setAttribute('aria-busy','true');const tok=++BCS.tok,out=$('bcsOut');out.innerHTML='';
  try{const ctx=await bcsContext(tok),{S}=await bcsPullAll(tok,ctx),L=structuredClone(bcsLocal()),ver=dbVer();bcsCheck(tok);let same=0;const D=[],so=[],lo=[],rest=[],proof=new Set();
    for(const [key,row] of L){const s=S.get(key);if(!s){lo.push(key);continue;}
      const h=await bcsHash(row);
      if(!s.del&&s.h===h)same++;else{D.push(key);if(s.del)rest.push(key);proof.add(bcsProof(key,s,h));}}
    for(const [key,s] of S)if(!s.del&&!L.has(key))so.push(key);
    bcsCheck(tok);BCS.proof=proof;BCS.last={same,D,so,lo,all:new Set([...D,...lo]),ver,rest:new Set(rest),rv:new Map(D.map(k=>[k,S.get(k).rv])),show:{D:50,lo:50},open:new Map()};BCS.pick=new Set([...D,...lo]);
    bcsMsg(tL(`비교 끝 — 같음 ${same.toLocaleString()} · 다름 ${D.length} · 서버에만 ${so.length} · 이 기기에만 ${lo.length}`,`Compared — same ${same.toLocaleString()} · different ${D.length} · server only ${so.length} · this device only ${lo.length}`));
    bcsDraw();}
  catch(e){if(e.message!=='stale')bcsMsg(e.message||tL('비교하지 못했습니다.','Comparison failed.'));}finally{if(tok===BCS.tok){BCS.busy=0;$('bcsBox').removeAttribute('aria-busy');}}}
async function bcsState(p){
  bcsShow();if(!BCS.owner)return;
  const tok=++BCS.tok;BCS.busy=0;$('bcsBox').removeAttribute('aria-busy');BCS.last=null;BCS.proof=null;BCS.pick=null;$('bcsOut').innerHTML='';
  const r=await gApi(p?'POST':'GET','admin/bc'+(p?'/'+p:''),p?{}:undefined);
  if(tok!==BCS.tok||BCS.owner!==bcsOwner()||r.uid&&r.uid!==BCS.owner)return;
  BCS.ctx=r.ok&&r.on&&r.match?JSON.stringify([r.company,r.uid,r.gen]):'';
  if(!r.ok){bcsMsg((SDL.lang!=='en'&&r.err)||tL('상태를 받지 못했습니다.','Could not load status.'));return;}
  BCS.st=r;bcsBtns();
  bcsMsg(tL(`${r.live?'전 직원 적용 중':r.on?'준비 켜짐(적용 전)':'꺼짐'} · 회사 ID ${r.company||'없음'}${r.env?'':' · 환경 값 SD_COMPANY 없음'}${r.company&&!r.match?' · 환경 값과 다름':''} · 세대 ${r.gen} · 순번 ${r.seq}`,
    `${r.live?'In use by everyone':r.on?'Prepared (not in use yet)':'Off'} · company ID ${r.company||'none'}${r.env?'':' · SD_COMPANY not set'}${r.company&&!r.match?' · differs from environment':''} · generation ${r.gen} · sequence ${r.seq}`));}
/* ── 행별 선택 화면(3.145.0) ── */
const BCS_F={d1:['출발일','Date'],stn:['기지','Station'],t0:['원래 기재','Original aircraft'],t:['기재','Aircraft'],c:['결항','Cancelled'],dt:['시각 이동(분)','Time shift (min)'],tail0:['처음 기재','First aircraft'],
  fr:['출발','From'],to:['도착','To'],kind:['종류','Type'],tail:['기재','Aircraft'],s:['시작','Start'],e:['끝','End'],label:['이름','Label']};
function bcsLabel(key){const a=key.split('|');if(a[0]==='inst')a.splice(1,a.length-3,a.slice(1,-2).join('|'));else a.splice(1,a.length-1,key.slice(6));
  if(a[0]==='inst')return `<b>${esc(a[1])}</b> · ${esc(a[2])} · ${esc(a[3])}`;
  const b=(DB.blocks||[]).find(x=>x.id===a[1]);return `<b>${tL('블록','Block')} ${esc(a[1])}</b>${b?' · '+esc(b.tail)+(b.label?' · '+esc(b.label):''):''}`;}
const bcsVal=(k,v)=>v===undefined?'–':(k==='s'||k==='e')&&Number.isInteger(v)?dstr(Math.floor(v/1440))+' '+hm(v,0).replace(/^(\d\d)(\d\d)$/,'$1:$2'):typeof v==='object'?JSON.stringify(v):String(v);
const bcsFlat=r=>r.tb==='block'?Object.assign({kind:r.kind,tail:r.tail,s:r.s,e:r.e},r.body||{}):Object.assign({d1:r.d1,stn:r.stn,t0:r.t0},r.body||{});
function bcsDiffHtml(key){const o=BCS.last.open.get(key);if(!o)return '';
  if(o.wait)return `<p class="msg">${tL('서버 값을 받는 중…','Loading the server value…')}</p>`;
  if(o.err)return `<p class="msg">${esc(o.err)}</p>`;
  if(o.del)return `<p class="msg">${tL('서버에서는 삭제된 행입니다. 업로드하면 이 기기 값으로 복원됩니다.','This row is deleted on the server. Uploading restores it with this device’s values.')}</p>`;
  const L=bcsFlat(o.loc),S=bcsFlat(o.srv),ks=[...new Set([...Object.keys(L),...Object.keys(S)])].filter(k=>mkcStable(L[k]===undefined?null:L[k])!==mkcStable(S[k]===undefined?null:S[k]));
  if(!ks.length)return `<p class="msg">${tL('지금은 서버 값과 같습니다. 다시 비교해 주세요.','The server value now matches. Compare again.')}</p>`;
  return `<table class="slt bcsdf"><tr><th>${tL('항목','Field')}</th><th>${tL('이 기기','This device')}</th><th>${tL('서버','Server')}</th></tr>${ks.map(k=>`<tr><td>${esc((BCS_F[k]||[k,k])[SDL.lang==='en'?1:0])}</td><td class="mono" data-noi18n>${esc(bcsVal(k,L[k]))}</td><td class="mono" data-noi18n>${esc(bcsVal(k,S[k]))}</td></tr>`).join('')}</table>`;}
function bcsDraw(){const out=$('bcsOut'),B=BCS.last,P=BCS.pick;if(!out||!B||!P){if(out)out.innerHTML='';return;}
  const focused=out.contains(document.activeElement)?document.activeElement:null;
  const attr=focused&&focused.getAttributeNames().find(x=>x.startsWith('data-bcs'));
  const grp=(g,title,note,keys)=>{if(!keys.length)return '';const n=keys.filter(k=>P.has(k)).length,show=keys.slice(0,B.show[g]);
    return `<section class="bcsg" data-g="${g}"><h4>${title} <small>${keys.length.toLocaleString()}${tL('행','')} · ${tL('선택','selected')} ${n.toLocaleString()}</small></h4><p class="msg">${note}</p>
      <div class="fields"><button type="button" class="btn sm" data-bcsall="${g}">${tL('모두 선택','Select all')}</button><button type="button" class="btn sm" data-bcsnone="${g}">${tL('선택 해제','Clear')}</button></div>
      <table class="slt bcst"><tr><th></th><th>${tL('행','Row')}</th><th>${tL('상태','Status')}</th><th></th></tr>${show.map(k=>`<tr${P.has(k)?' class="on"':''}><td class="c"><input type="checkbox" data-bcsk="${esc(k)}"${P.has(k)?' checked':''} aria-label="${tL('올릴 행으로 선택','Select row to upload')} ${esc(k)}"></td><td class="l" data-noi18n>${bcsLabel(k)}</td>
        <td>${g==='lo'?tL('서버에 없음','Not on server'):B.rest.has(k)?tL('서버에서 삭제됨','Deleted on server'):tL('서버와 다름','Differs from server')}</td><td>${g==='D'?`<button type="button" class="btn sm" data-bcsdf="${esc(k)}" aria-label="${B.open.has(k)?tL('차이 닫기','Hide difference'):tL('차이 보기','Show difference')} ${esc(k)}" aria-expanded="${B.open.has(k)}">${B.open.has(k)?tL('차이 닫기','Hide difference'):tL('차이 보기','Show difference')}</button>`:''}</td></tr>${B.open.has(k)?`<tr class="bcsdr"><td></td><td colspan="3">${bcsDiffHtml(k)}</td></tr>`:''}`).join('')}</table>
      ${keys.length>show.length?`<button type="button" class="btn sm" data-bcsmore="${g}">${tL(`더 보기(${(keys.length-show.length).toLocaleString()}행 남음)`,`Show more (${(keys.length-show.length).toLocaleString()} left)`)}</button>`:''}</section>`;};
  const nD=B.D.filter(k=>P.has(k)).length,nL=B.lo.filter(k=>P.has(k)).length;
  out.innerHTML=grp('D',tL('다름','Different'),tL('선택한 행은 서버 값을 이 기기 값으로 변경합니다. 선택하지 않은 행은 서버 값을 그대로 둡니다.','Selected rows replace the server value with this device’s value. Unselected rows keep the server value.'),B.D)
    +grp('lo',tL('이 기기에만','This device only'),tL('선택한 행은 서버에 새로 추가합니다.','Selected rows are added to the server.'),B.lo)
    +(B.so.length?`<section class="bcsg"><h4>${tL('서버에만','Server only')} <small>${B.so.length.toLocaleString()}${tL('행','')}</small></h4><p class="msg">${tL('이 시험에서는 이 기기로 가져오지 않습니다.','Not imported to this device in this trial.')}</p><p class="mono msg" data-noi18n>${B.so.slice(0,20).map(k=>esc(k.split('|').slice(1).join(' · '))).join(' / ')}${B.so.length>20?' …':''}</p></section>`:'')
    +(B.D.length+B.lo.length?`<div class="fields bcsgo"><span class="msg" id="bcsSel">${tL(`선택: 변경 ${nD.toLocaleString()}행 · 추가 ${nL.toLocaleString()}행`,`Selected: ${nD.toLocaleString()} to replace · ${nL.toLocaleString()} to add`)}</span><button type="button" class="btn pri" id="bcsUpSel"${nD+nL?'':' disabled'}>${tL('선택한 행 업로드','Upload selected rows')}</button></div>`:'');
  if(attr){
    const value=focused.getAttribute(attr);
    const next=Array.from(out.querySelectorAll('['+attr+']')).find(x=>x.getAttribute(attr)===value);
    (next||out.querySelector('[data-g="'+value+'"] [data-bcsk]'))?.focus({preventScroll:true});
  }
}
async function bcsDiff(key){const B=BCS.last;if(!B||BCS.busy)return;
  if(B.open.has(key)){B.open.delete(key);bcsDraw();return;}
  const tok=BCS.tok,o={wait:1};B.open.set(key,o);bcsDraw();
  const done=x=>{if(tok!==BCS.tok||BCS.last!==B||B.open.get(key)!==o)return;Object.assign(o,{wait:0},x);bcsDraw();};
  try{const loc=bcsLocal().get(key),a=key.split('|'),k=[a[0],a.slice(1).join('|')];
    if(!loc)return done({err:tL('이 기기에서 이 행이 없어졌습니다. 다시 비교해 주세요.','This row is no longer on this device. Compare again.')});
    const r=await gApi('POST','bc/rows',{ctx:BCS.ctx,keys:[k]});
    if(!r.ok)return done({err:(SDL.lang!=='en'&&r.err)||tL('서버 값을 받지 못했습니다.','Could not load the server value.')});
    const w=(r.rows||[])[0];
    if(!w||r.gen!==JSON.parse(BCS.ctx)[2]||JSON.stringify(w.key)!==JSON.stringify(k)||w.rv!==B.rv.get(key)||B.ver!==dbVer())return done({err:tL('비교한 후 서버 값이 변경되었습니다. 다시 비교해 주세요.','The server value changed after the comparison. Compare again.')});
    done(w.del?{del:1}:{loc,srv:Object.assign({tb:w.tb},w.d)});}
  catch(e){done({err:tL('서버 값을 받지 못했습니다.','Could not load the server value.')});}}
document.addEventListener('change',e=>{const c=e.target.closest&&e.target.closest('#bcsOut [data-bcsk]');if(!c||!BCS.pick)return;
  if(c.checked)BCS.pick.add(c.dataset.bcsk);else BCS.pick.delete(c.dataset.bcsk);bcsDraw();});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#bcsOut [data-bcsall],#bcsOut [data-bcsnone],#bcsOut [data-bcsmore],#bcsOut [data-bcsdf],#bcsUpSel');if(!t||!BCS.last||!BCS.pick)return;
  const B=BCS.last,d=t.dataset;
  if(d.bcsall){B[d.bcsall].forEach(k=>BCS.pick.add(k));bcsDraw();}
  else if(d.bcsnone){B[d.bcsnone].forEach(k=>BCS.pick.delete(k));bcsDraw();}
  else if(d.bcsmore){B.show[d.bcsmore]+=200;bcsDraw();}
  else if(d.bcsdf)bcsDiff(d.bcsdf);
  else if(t.id==='bcsUpSel')bcsUp(true);});
/* 3단계(3.193.0): 적용 중에는 올리기 · 비교를 막음(엔진이 저장 · 받기를 맡음) */
function bcsBtns(){const r=BCS.st||{},L=!!r.live,h=(i,v)=>{const b=$(i);if(b)b.hidden=v;};h('bcsLive',!r.on||L);h('bcsLvOff',!L);h('bcsOn',!!r.on);h('bcsOff',!r.on);h('bcsUp',!r.on||L);h('bcsCmp',!r.on||L);}
async function bcsLive(on){bcsShow();if(!BCS.owner||BCS.busy)return;
  if(!await ask(on?tL('바차트 서버 저장을 전 직원에게 적용하시겠습니까? 각 기기의 바차트가 서버 자료로 바뀌고, 서로 다른 변경은 그 기기에 보관됩니다.','Use server storage for everyone? Each device switches to the server data, and changes that differ are kept aside on that device.'):tL('적용을 해제하시겠습니까? 각 기기는 지금 화면의 바차트로 이 기기 저장을 이어서 사용합니다.','Stop using server storage for everyone? Each device keeps its current bar chart and saves on the device again.')))return;
  const r=await gApi('POST','admin/bc/live',{on});if(!r.ok){bcsMsg((SDL.lang!=='en'&&r.err)||(r.empty?tL('서버에 등록된 자료가 없습니다. 이 기기의 바차트를 먼저 업로드해 주세요.','There is no data on the server. Upload this device’s bar chart first.'):tL('변경하지 못했습니다.','Could not change.')));return;}
  await bcsState();try{await gSync();}catch(e){}}
document.addEventListener('click',e=>{const b=e.target.closest('#bcsSt,#bcsOn,#bcsOff,#bcsUp,#bcsCmp,#bcsLive,#bcsLvOff');if(!b)return;
  if(b.id==='bcsLive'||b.id==='bcsLvOff'){bcsLive(b.id==='bcsLive');return;}
  if(b.id==='bcsSt')bcsState();else if(b.id==='bcsOn')bcsState('on');else if(b.id==='bcsOff')bcsState('off');else if(b.id==='bcsUp')bcsUp();else bcsCmp();});
setInterval(bcsShow,3000);
