/* ══════════ 3.144.0 A6 2단계 — 바차트 서버 저장 어댑터(메이커 시험) ══════════
   폴더 경로(hubSync)는 그대로 두고, 서버 경로만 따로: 상태(admin/bc) · 올리기(bc/save, 10줄 · 55,000바이트씩, 요청 번호 rid) · 이어 받기(bc/pull, 끝 순번 고정).
   서버에서 받은 행은 이 기기 바차트에 넣지 않고 비교에만 씀(시험 수입). 회사 · 계정이 바뀌면 진행 중 응답은 버림(BCS.tok). */
const BCS={busy:0,tok:0,last:null};
const bcsMsg=t=>{const m=$('bcsMsg');if(m)m.textContent=t;};
function bcsShow(){const b=$('bcsBox');if(!b)return;const ok=typeof lgSrv==='function'&&lgSrv()&&typeof GS!=='undefined'&&GS.me&&GS.me.mk&&!window.SD_DEMO;b.hidden=!ok;}
function bcsTo(fn,fr){if(!bcsTo.m||bcsTo.v!==dbVer()){bcsTo.m={};bcsTo.v=dbVer();for(const p of allPats())bcsTo.m[p.fn+'|'+p.fr]=p.to;}return bcsTo.m[fn+'|'+fr]||'';}
/* 이 기기 자료 → 서버 행(키 → 행). inst 키 = 편명|날짜|출발 */
function bcsLocal(){const M=new Map();
  for(const k in DB.inst){const v=DB.inst[k];if(!v)continue;const [fn,d,fr]=k.split('|');if(!fn||!/^\d{4}-\d{2}-\d{2}$/.test(d||'')||!fr)continue;
    const body=Object.assign({fr,to:bcsTo(fn,fr)},v);M.set('inst|'+k,{tb:'inst',k,d1:d,stn:fr,t0:String(v.t0||''),body});}
  for(const b of DB.blocks||[]){if(!b||!b.id||!b.tail||!Number.isInteger(b.s)||!Number.isInteger(b.e)||!(b.s<b.e))continue;const {id,tail,s,e,kind,...rest}=b;M.set('block|'+id,{tb:'block',k:id,kind:String(kind||'blk').slice(0,20),tail:String(tail).slice(0,12),s,e,body:rest});}
  return M;}
const bcsSame=(a,b)=>JSON.stringify(mkcStable(a))===JSON.stringify(mkcStable(b));
/* 서버 전체 받기(끝 순번 고정 · 쪽마다 이어서). 결과: 키 → {rv,del,d} */
async function bcsPullAll(tok){const S=new Map();let q='lim=500',pg=0;
  for(;;){const r=await gApi('GET','bc/pull?'+q);if(tok!==BCS.tok)throw Error('stale');if(!r.ok){if(r.resync&&pg<3){S.clear();q='lim=500';pg++;continue;}throw Error(r.err||'서버 자료를 받지 못했습니다.');}
    for(const x of r.rows||[]){const key=x.key[0]==='inst'?'inst|'+x.key[1]:x.key[0]==='block'?'block|'+x.key[1]:null;if(!key)continue;if(x.gone){S.delete(key);continue;}S.set(key,{rv:x.rv,del:x.del,d:x.d});}
    bcsMsg(tL(`서버 자료 받는 중… ${S.size.toLocaleString()}행`,`Receiving server data… ${S.size.toLocaleString()} rows`));
    if(r.done)return S;q=`gen=${r.gen}&seq=${r.seq}&ord=${r.ord}&end=${r.end}&acl=${encodeURIComponent(r.acl)}&lim=500`;}}
const bcsRid=()=>'b'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
async function bcsUp(){if(BCS.busy)return;BCS.busy=1;const tok=++BCS.tok;const out=$('bcsOut');out.innerHTML='';
  try{const S=await bcsPullAll(tok),L=bcsLocal(),send=[];
    for(const [key,row] of L){const s=S.get(key);if(s&&!s.del&&bcsSame(s.d.body,row.body)&&(row.tb!=='block'||(s.d.s===row.s&&s.d.e===row.e&&s.d.tail===row.tail)))continue;send.push(Object.assign({rv:s?s.rv:0},row));}
    let n=0,bad=[],part=[],bytes=0;const flush=async()=>{if(!part.length)return;const rows=part;part=[];bytes=0;
      for(let t=0;t<2;t++){const r=await gApi('POST','bc/save',{rid:bcsRid(),rows});if(tok!==BCS.tok)throw Error('stale');
        if(r.ok){n+=rows.length;return;}if(t===0&&!r.conflict&&!/권한|담당|겹칩/.test(r.err||''))continue;bad.push(...rows.map(x=>[x.k,r.err||'']));return;}};
    for(const row of send){const sz=new TextEncoder().encode(JSON.stringify(row)).length;if(sz>60000){bad.push([row.k,tL('행이 너무 큽니다','Row too large')]);continue;}
      if(part.length>=10||bytes+sz>55000)await flush();part.push(row);bytes+=sz;bcsMsg(tL(`올리는 중… ${n.toLocaleString()} / ${send.length.toLocaleString()}행`,`Uploading… ${n.toLocaleString()} / ${send.length.toLocaleString()} rows`));}
    await flush();
    bcsMsg(tL(`올리기 끝 — 이 기기 ${L.size.toLocaleString()}행 중 바뀐 ${send.length.toLocaleString()}행, 저장 ${n.toLocaleString()} · 실패 ${bad.length}`,`Upload done — ${send.length.toLocaleString()} of ${L.size.toLocaleString()} rows changed, saved ${n.toLocaleString()} · failed ${bad.length}`));
    if(bad.length)out.innerHTML=`<table class="slt"><tr><th>${tL('키','Key')}</th><th>${tL('이유','Reason')}</th></tr>${bad.slice(0,30).map(([k,e])=>`<tr><td class="mono">${esc(k)}</td><td class="l">${esc(e)}</td></tr>`).join('')}</table>`;}
  catch(e){if(e.message!=='stale')bcsMsg(e.message||tL('올리지 못했습니다.','Upload failed.'));}finally{BCS.busy=0;}}
async function bcsCmp(){if(BCS.busy)return;BCS.busy=1;const tok=++BCS.tok,out=$('bcsOut');out.innerHTML='';
  try{const S=await bcsPullAll(tok),L=bcsLocal();let same=0;const D=[],so=[],lo=[];
    for(const [key,row] of L){const s=S.get(key);if(!s||s.del){lo.push(key);continue;}if(bcsSame(s.d.body,row.body))same++;else D.push(key);}
    for(const [key,s] of S)if(!s.del&&!L.has(key))so.push(key);
    BCS.last={same,D,so,lo};
    bcsMsg(tL(`비교 끝 — 같음 ${same.toLocaleString()} · 다름 ${D.length} · 서버에만 ${so.length} · 이 기기에만 ${lo.length}`,`Compared — same ${same.toLocaleString()} · different ${D.length} · server only ${so.length} · this device only ${lo.length}`));
    const li=(t,a)=>a.length?`<h4>${t} (${a.length})</h4><p class="mono msg">${a.slice(0,20).map(esc).join(' · ')}${a.length>20?' …':''}</p>`:'';
    out.innerHTML=li(tL('다름','Different'),D)+li(tL('서버에만','Server only'),so)+li(tL('이 기기에만','This device only'),lo);}
  catch(e){if(e.message!=='stale')bcsMsg(e.message||tL('비교하지 못했습니다.','Comparison failed.'));}finally{BCS.busy=0;}}
async function bcsState(p){const r=await gApi(p?'POST':'GET','admin/bc'+(p?'/'+p:''),p?{}:undefined);
  if(!r.ok){bcsMsg(r.err||tL('상태를 받지 못했습니다.','Could not load status.'));return;}
  bcsMsg(tL(`${r.on?'켜짐':'꺼짐'} · 회사 ID ${r.company||'없음'}${r.env?'':' · 환경 값 SD_COMPANY 없음'}${r.company&&!r.match?' · 환경 값과 다름':''} · 세대 ${r.gen} · 순번 ${r.seq}`,
    `${r.on?'On':'Off'} · company ID ${r.company||'none'}${r.env?'':' · SD_COMPANY not set'}${r.company&&!r.match?' · differs from environment':''} · generation ${r.gen} · sequence ${r.seq}`));}
document.addEventListener('click',e=>{const b=e.target.closest('#bcsSt,#bcsOn,#bcsOff,#bcsUp,#bcsCmp');if(!b)return;
  if(b.id==='bcsSt')bcsState();else if(b.id==='bcsOn')bcsState('on');else if(b.id==='bcsOff')bcsState('off');else if(b.id==='bcsUp')bcsUp();else bcsCmp();});
setInterval(bcsShow,3000);
