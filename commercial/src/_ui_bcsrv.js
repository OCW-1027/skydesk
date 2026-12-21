/* ══════════ 3.144.0 A6 2단계 — 바차트 서버 저장 어댑터(메이커 시험) ══════════
   폴더 경로(hubSync)는 그대로 두고, 서버 경로만 따로: 상태(admin/bc) · 올리기(bc/save, 10줄 · 55,000바이트씩, 요청 번호 rid) · 이어 받기(bc/pull, 끝 순번 고정).
   서버에서 받은 행은 이 기기 바차트에 넣지 않고 비교에만 씀(시험 수입). 회사 · 계정이 바뀌면 진행 중 응답은 버림(BCS.tok). */
const BCS={busy:0,tok:0,last:null};
const bcsMsg=t=>{const m=$('bcsMsg');if(m)m.textContent=t;};
const bcsOwner=()=>!TABOFF&&!POP&&lgSrv()&&GS.me?.mk&&!window.SD_DEMO?GS.me.id:'';
function bcsShow(){
  const b=$('bcsBox');if(!b)return;
  const id=bcsOwner();b.hidden=!id;
  if(BCS.owner!==id){
    BCS.owner=id;BCS.tok++;BCS.busy=0;$('bcsBox').removeAttribute('aria-busy');BCS.last=null;BCS.ctx='';BCS.proof=null;
    $('bcsOut').textContent='';bcsMsg('');
  }
}
function bcsCheck(tok){
  bcsShow();
  if(tok!==BCS.tok||!BCS.owner)throw Error('stale');
}
async function bcsContext(tok){
  const r=await gApi('GET','admin/bc');bcsCheck(tok);
  if(!r.ok||!r.on||!r.match||r.uid!==BCS.owner)throw Error(r.err||tL('계정과 회사 설정을 확인해 주세요.','Check account and company.'));
  const ctx=JSON.stringify([r.company,r.uid,r.gen]),was=BCS.ctx;
  if(!r.acl)throw Error(tL('서버를 업데이트해 주세요.','Update the server.'));
  if(BCS.mark!==r.acl||was!==ctx)BCS.proof=null;
  BCS.ctx=ctx;BCS.mark=r.acl;BCS.last=null;
  if(was&&was!==ctx)throw Error(tL('회사가 바뀌었습니다. 비교부터 다시 해 주세요.','Company changed. Compare again.'));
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
  for(const k in DB.inst){const v=DB.inst[k];if(!v)continue;const [fn,d,fr]=k.split('|');if(!fn||!/^\d{4}-\d{2}-\d{2}$/.test(d||'')||!fr)continue;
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
  return new Promise(resolve=>{
    const q=indexedDB.open('sd-bcs-index',1);
    q.onupgradeneeded=()=>q.result.createObjectStore('snap');
    q.onerror=q.onblocked=()=>resolve(null);
    q.onsuccess=()=>{
      const db=q.result;let tx;
      try{
        tx=db.transaction('snap',value===undefined?'readonly':'readwrite');
        const s=tx.objectStore('snap'),read=s.get(key);
        tx.oncomplete=()=>resolve(value===undefined?read.result:true);
        tx.onabort=()=>resolve(null);
        read.onsuccess=()=>{
          if(value===undefined)return;
          const a=read.result;
          if(!value)s.delete(key);
          else if(!a||!(a.rows instanceof Map)||!(a.seq>value.seq||a.seq===value.seq&&a.ord>value.ord))s.put(value,key);
        };
      }catch{resolve(null);}
      finally{db.close();}
    };
  }).catch(()=>null);
}
async function bcsPullAll(tok,ctx){
  const acl=BCS.mark,gen=JSON.parse(ctx)[2],key=JSON.stringify([ctx,acl,1]);
  let snap=await bcsCache(key),reset=false;
  if(!(snap?.rows instanceof Map)||!Number.isSafeInteger(snap.seq)||!Number.isSafeInteger(snap.ord))snap=null;
  let S=snap?.rows||new Map(),prev=snap,end=null;
  for(;;){
    bcsCheck(tok);
    const q=new URLSearchParams({ctx,lim:'500'});
    if(prev)for(const [k,v] of Object.entries({gen,seq:prev.seq,ord:prev.ord,acl}))q.set(k,v);
    if(end!==null)q.set('end',end);
    const r=await gApi('GET','bc/pull?'+q);bcsCheck(tok);
    if(!r.ok){
      if(r.resync&&prev&&!reset&&r.acl===acl&&r.gen===gen){
        await bcsCache(key,null);S=new Map();prev=end=null;reset=true;continue;
      }
      throw Error(r.err||tL('이력 기준을 확인한 뒤 다시 비교해 주세요.','Check the history baseline and compare again.'));
    }
    if(!Array.isArray(r.rows)||r.gen!==gen||r.acl!==acl||!Number.isSafeInteger(r.end)||
       (end!==null&&end!==r.end)||!Number.isSafeInteger(r.seq)||!Number.isSafeInteger(r.ord)||r.seq>r.end||
       (prev&&(r.seq<prev.seq||r.seq===prev.seq&&(r.ord<prev.ord||!r.done&&r.ord===prev.ord)))||
       (!prev&&!r.done&&!r.seq)||(r.done&&r.seq!==r.end))
      throw Error(tL('권한 또는 이어 받기 위치가 바뀌었습니다. 다시 비교해 주세요.','Access or cursor changed. Compare again.'));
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
// 비교 화면에서 확인한 서버 판과 기기 내용이 둘 다 같을 때만 기존 행을 바꾼다.
function bcsProof(key,s,h){return JSON.stringify([key,s.rv,s.del,h]);}

const bcsRid=()=>crypto.randomUUID();
async function bcsUp(){
  bcsShow();if(!BCS.owner||BCS.busy)return;BCS.busy=1;$('bcsBox').setAttribute('aria-busy','true');
  const tok=++BCS.tok,out=$('bcsOut');out.innerHTML='';
  try{
    const ctx=await bcsContext(tok),{S,key:cacheKey,done,acl}=await bcsPullAll(tok,ctx),L=structuredClone(bcsLocal()),send=[];
    bcsCheck(tok);
    const proof=BCS.proof,hashes=new Map(),version=dbVer();
    BCS.proof=null;
    let changed=0;
    for(const [key,row] of L){
      const s=S.get(key),h=await bcsHash(row);hashes.set(key,h);
      if(s&&!s.del&&s.h===h)continue;
      if(s){
        if(!proof?.has(bcsProof(key,s,h)))throw Error(tL('서버와 다른 행이 있습니다. 먼저 서버 자료와 비교해 주세요.','Server rows differ. Compare before uploading.'));
        changed++;
      }
      send.push({...row,rv:s?s.rv:0});
    }
    bcsCheck(tok);
    if(changed&&!window.confirm(tL(`서버 ${changed}행을 이 기기 값으로 변경합니다. 삭제된 행은 복원됩니다. 계속할까요?`,`Replace ${changed} server rows with local values, restoring deleted rows. Continue?`))){
      bcsMsg(tL('취소했습니다.','Cancelled.'));return;
    }
    let n=0,part=[],rid=bcsRid();const bad=[],utf=new TextEncoder();
    const size=rows=>utf.encode(JSON.stringify({ctx,acl,rid,rows})).length;
    const flush=async()=>{
      if(!part.length)return;
      bcsCheck(tok);
      if(dbVer()!==version)throw Error(tL('기기 자료가 바뀌었습니다. 다시 비교해 주세요.','Local data changed. Compare again.'));
      const rows=part;part=[];
      const r=await gApi('POST','bc/save',{ctx,acl,rid,rows});bcsCheck(tok);
      if(!r.ok){
        const reason=r.err||tL('결과 미확인','Unconfirmed');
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
      part.push(row);bcsMsg(tL(`올리는 중… ${n.toLocaleString()} / ${send.length.toLocaleString()}행`,`Uploading… ${n.toLocaleString()} / ${send.length.toLocaleString()} rows`));
    }
    await flush();bcsCheck(tok);
    if(n){await bcsCache(cacheKey,done);bcsCheck(tok);}
    bcsMsg(tL(`올리기 끝 — 이 기기 ${L.size.toLocaleString()}행 중 바뀐 ${send.length.toLocaleString()}행, 저장 ${n.toLocaleString()} · 실패 ${bad.length}`,`Upload done — ${send.length.toLocaleString()} of ${L.size.toLocaleString()} rows changed, saved ${n.toLocaleString()} · failed ${bad.length}`));
    if(bad.length)out.innerHTML=`<table class="slt"><tr><th>${tL('키','Key')}</th><th>${tL('이유','Reason')}</th></tr>${bad.slice(0,30).map(([k,e])=>`<tr><td class="mono">${esc(k)}</td><td class="l">${esc(e)}</td></tr>`).join('')}</table>`;}
  catch(e){if(e.message!=='stale')bcsMsg(e.message||tL('올리지 못했습니다.','Upload failed.'));}finally{if(tok===BCS.tok){BCS.busy=0;$('bcsBox').removeAttribute('aria-busy');}}}
async function bcsCmp(){bcsShow();if(!BCS.owner||BCS.busy)return;BCS.proof=null;BCS.busy=1;$('bcsBox').setAttribute('aria-busy','true');const tok=++BCS.tok,out=$('bcsOut');out.innerHTML='';
  try{const ctx=await bcsContext(tok),{S}=await bcsPullAll(tok,ctx),L=structuredClone(bcsLocal());bcsCheck(tok);let same=0;const D=[],so=[],lo=[],rest=[],proof=new Set();
    for(const [key,row] of L){const s=S.get(key);if(!s){lo.push(key);continue;}
      const h=await bcsHash(row);
      if(!s.del&&s.h===h)same++;else{D.push(key);if(s.del)rest.push(key);proof.add(bcsProof(key,s,h));}}
    for(const [key,s] of S)if(!s.del&&!L.has(key))so.push(key);
    bcsCheck(tok);BCS.proof=proof;BCS.last={same,D,so,lo};
    bcsMsg(tL(`비교 끝 — 같음 ${same.toLocaleString()} · 다름 ${D.length} · 서버에만 ${so.length} · 이 기기에만 ${lo.length}`,`Compared — same ${same.toLocaleString()} · different ${D.length} · server only ${so.length} · this device only ${lo.length}`));
    const li=(t,a)=>a.length?`<h4>${t} (${a.length})</h4><p class="mono msg">${a.slice(0,20).map(esc).join(' · ')}${a.length>20?' …':''}</p>`:'';
    out.innerHTML=li(tL('다름','Different'),D)+li(tL('이 중 서버에서 삭제됨','Of these, deleted on server'),rest)+li(tL('서버에만','Server only'),so)+li(tL('이 기기에만','This device only'),lo);}
  catch(e){if(e.message!=='stale')bcsMsg(e.message||tL('비교하지 못했습니다.','Comparison failed.'));}finally{if(tok===BCS.tok){BCS.busy=0;$('bcsBox').removeAttribute('aria-busy');}}}
async function bcsState(p){
  bcsShow();if(!BCS.owner)return;
  const tok=++BCS.tok;BCS.busy=0;$('bcsBox').removeAttribute('aria-busy');BCS.last=null;BCS.proof=null;$('bcsOut').innerHTML='';
  const r=await gApi(p?'POST':'GET','admin/bc'+(p?'/'+p:''),p?{}:undefined);
  if(tok!==BCS.tok||BCS.owner!==bcsOwner()||r.uid&&r.uid!==BCS.owner)return;
  BCS.ctx=r.ok&&r.on&&r.match?JSON.stringify([r.company,r.uid,r.gen]):'';
  if(!r.ok){bcsMsg(r.err||tL('상태를 받지 못했습니다.','Could not load status.'));return;}
  bcsMsg(tL(`${r.on?'켜짐':'꺼짐'} · 회사 ID ${r.company||'없음'}${r.env?'':' · 환경 값 SD_COMPANY 없음'}${r.company&&!r.match?' · 환경 값과 다름':''} · 세대 ${r.gen} · 순번 ${r.seq}`,
    `${r.on?'On':'Off'} · company ID ${r.company||'none'}${r.env?'':' · SD_COMPANY not set'}${r.company&&!r.match?' · differs from environment':''} · generation ${r.gen} · sequence ${r.seq}`));}
document.addEventListener('click',e=>{const b=e.target.closest('#bcsSt,#bcsOn,#bcsOff,#bcsUp,#bcsCmp');if(!b)return;
  if(b.id==='bcsSt')bcsState();else if(b.id==='bcsOn')bcsState('on');else if(b.id==='bcsOff')bcsState('off');else if(b.id==='bcsUp')bcsUp();else bcsCmp();});
setInterval(bcsShow,3000);
