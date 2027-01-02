/* ═════════ 3.138.0 G6: 로그인 없이 시연(가상 항공사 벨라에어)
   · 입장 코드로 들어온 기기(3.211.0 — localStorage sdGateV = 입장이 끝나는 시각, 길어도 12시간)에서 시작. 개발 PC에서는 주소 ?demo=vela
   · 서버(/api/g) 대신 브라우저 안 SQLite(sql.js)에서 같은 서버 코드(assets/demo/srv.mjs)를 돌림 — 실제 서버 · 실제 계정 · 실제 자료에 닿지 않음
   · 이 기기 저장(브라우저 저장소 · IndexedDB)은 읽지도 쓰지도 않음 — 처음 자료(공개 시간표 + 가상 영업 자료)에서 시작, 아무것도 남기지 않음
   · 화면의 항공사 이름 · 편명 · 등록부호는 가상(벨라에어 · VL · VL-)으로 변경해 보임(_ui_vela.js) ═════════ */
(function(){
  /* 3.157.1(사장님 12/24): 공개 시연을 닫아 둠 — 다시 열 때 true로 변경하면 단추 · ?demo=vela · 시연 파일(sync_works.sh)이 함께 열림. 개발 PC(localhost)에서는 시험용으로 항상 열림 */
  const SD_DEMO_OPEN=false;
  let visit=false;try{visit=Number(localStorage.getItem('sdGateV'))>Date.now()&&sessionStorage.getItem('sdVelaX')!=='1';}catch(e){}
  const open=SD_DEMO_OPEN||visit||/^(localhost|127\.0\.0\.1)$/.test(location.hostname);window.SD_DEMO_OK=open?1:0;
  let on=false;
  try{const q=new URLSearchParams(location.search);
    if(!open)sessionStorage.removeItem('sdVela');
    if(q.get('demo')==='vela'){if(open)sessionStorage.setItem('sdVela','1');q.delete('demo');const s=q.toString();history.replaceState(null,'',location.pathname+(s?'?'+s:'')+location.hash);}
    if(visit)sessionStorage.setItem('sdVela','1');
    on=open&&sessionStorage.getItem('sdVela')==='1';}catch(e){}
  if(!on||!/^https?:$/.test(location.protocol)||window.SD_APP)return;
  window.SD_DEMO=1;
  /* 브라우저 저장소: 이 탭 메모리에서만(언어 · 글자 크기만 원래 값을 읽음) */
  try{const LS=window.localStorage,P=Storage.prototype,sI=P.setItem,gI=P.getItem,rI=P.removeItem,cl=P.clear,ov=new Map(),gone=new Set(),KEEP=new Set(['sdLang','sd-fz']);
    P.setItem=function(k,v){if(this!==LS)return sI.call(this,k,v);k=String(k);ov.set(k,String(v));gone.delete(k);if(KEEP.has(k))try{sI.call(sessionStorage,'sdVelaK:'+k,String(v));}catch(e){}};   /* 3.146.3: 시연 중 변경한 언어 · 글자 크기는 이 탭에만 남김(화면을 다시 읽어도 유지, 기기 저장소는 그대로) */
    P.getItem=function(k){if(this!==LS)return gI.call(this,k);k=String(k);if(ov.has(k))return ov.get(k);if(gone.has(k)||!KEEP.has(k))return null;try{const t=gI.call(sessionStorage,'sdVelaK:'+k);if(t!=null)return t;}catch(e){}return gI.call(this,k);};
    const dropK=k=>{try{rI.call(sessionStorage,'sdVelaK:'+k);}catch(e){}};   /* 3.150.2: 지운 언어 · 글자 크기는 이 탭 사본도 지움 — 화면을 다시 읽으면 기기의 원래 값(시연 종료와 같은 상태) */
    P.removeItem=function(k){if(this!==LS)return rI.call(this,k);k=String(k);ov.delete(k);gone.add(k);if(KEEP.has(k))dropK(k);};
    P.clear=function(){if(this!==LS)return cl.call(this);ov.clear();KEEP.forEach(k=>{gone.add(k);dropK(k);});};}catch(e){}
  /* 서버 대신: 브라우저 안 서버(요청은 한 번에 하나씩 — sql.js는 동시 거래를 지원하지 않음) */
  const V=()=>window.SD_BUILD||'0',of=window.fetch.bind(window),O=location.origin;let ck='',boot=null,Q=Promise.resolve();
  const pwd=()=>{const a=new Uint8Array(18);crypto.getRandomValues(a);return 'Vela-'+Array.from(a,b=>(b%36).toString(36)).join('');};
  const d1=SQL=>{const db=new SQL.Database(),nm=a=>a.map(v=>v===undefined?null:typeof v==='boolean'?(v?1:0):v);
    const rows=(s,a)=>{const st=db.prepare(s);try{st.bind(a);const o=[];while(st.step())o.push(st.getAsObject());return o;}finally{st.free();}};
    const isRead=s=>/^\s*(SELECT|WITH|PRAGMA)/i.test(s)&&!/\b(INSERT|UPDATE|DELETE|REPLACE)\b/i.test(s.replace(/'[^']*'/g,''));
    class St{constructor(s,a){this.sql=s;this.args=a||[];}
      bind(...a){return new St(this.sql,nm(a));}
      async first(){const r=rows(this.sql,this.args);return r.length?r[0]:null;}
      async all(){return {results:rows(this.sql,this.args)};}
      async run(){if(isRead(this.sql))return {results:rows(this.sql,this.args),meta:{changes:0}};
        const st=db.prepare(this.sql);let out=[];try{st.bind(this.args);while(st.step())out.push(st.getAsObject());}finally{st.free();}
        return {results:out,meta:{changes:db.getRowsModified(),last_row_id:rows('SELECT last_insert_rowid() AS i',[])[0].i}};}}
    return {prepare:s=>new St(s),async batch(L){db.exec('BEGIN');try{const o=[];for(const s of L)o.push(await s.run());db.exec('COMMIT');return o;}catch(e){try{db.exec('ROLLBACK');}catch(_){}throw e;}},async exec(s){db.exec(s);return {count:1};}};};
  const tell=t=>{let b=document.getElementById('demoLd');if(!b&&t){b=document.createElement('div');b.id='demoLd';b.className='demold';b.setAttribute('role','status');(document.body||document.documentElement).appendChild(b);}if(b){if(t)b.textContent=t;else b.remove();}};
  const script=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error(src));document.head.appendChild(s);});
  async function raw(srv,m,p,body){const h=new Map([['origin',O],['x-g','1'],['content-type','application/json'],['user-agent',navigator.userAgent.slice(0,160)]]);if(ck)h.set('cookie',ck);
    const url=O+'/api/g/'+p,t=m==='GET'||m==='HEAD'?'':(body==null?'':typeof body==='string'?body:JSON.stringify(body));
    const req={method:m,url,headers:{get:k=>h.has(String(k).toLowerCase())?h.get(String(k).toLowerCase()):null},text:async()=>t,json:async()=>JSON.parse(t||'{}'),arrayBuffer:async()=>new TextEncoder().encode(t).buffer};
    const r=await srv.onRequest({request:req,env:{GDB:srv.db},waitUntil:x=>{try{Promise.resolve(x).catch(()=>{});}catch(_){}}});
    const c=r.headers.get('X-Demo-Cookie');if(c){const mm=/^gs=([^;]*)/.exec(c);ck=mm&&mm[1]?'gs='+mm[1]:'';}
    return r;}
  function start(){return boot||(boot=(async()=>{tell('시연 자료를 준비하는 중입니다 — 가상 항공사 벨라에어');
    await script('/assets/demo/sql-wasm.js?v='+V());
    const SQL=await window.initSqlJs({locateFile:f=>'/assets/demo/'+f+'?v='+V()});
    const M=await import('/assets/demo/srv.mjs?v='+V()),srv={onRequest:M.onRequest,db:d1(SQL)};
    await raw(srv,'POST','setup',{lid:'vela',nm:(()=>{try{return localStorage.getItem('sdLang')==='en';}catch(e){return false;}})()?'Demo Admin':'시연 관리자',dept:'경영지원팀',pw:pwd()}   /* 3.146.1: 영어 화면으로 시연을 시작하면 계정 이름도 영어(화면 사진용 — 언어 설정 값만 읽음) */);
    await raw(srv,'POST','admin/seed',{});
    tell('');return srv;})().catch(e=>{boot=null;tell('시연 자료를 준비하지 못했습니다. 새로 고침해 주세요.');throw e;}));}
  window.fetch=function(u,o){const s=typeof u==='string'?u:(u&&u.url)||'';
    let p=s.startsWith(O+'/api/g')?s.slice(O.length):s;if(!p.startsWith('/api/g'))return of(u,o);
    p=p.replace(/^\/api\/g\/?/,'');const m=((o&&o.method)||'GET').toUpperCase(),b=o&&o.body;
    const job=Q.then(async()=>{const srv=await start();return raw(srv,m,p,b);});Q=job.catch(()=>{});
    return job.catch(()=>new Response(JSON.stringify({ok:false,err:'시연 서버를 준비하지 못했습니다.'}),{status:503,headers:{'Content-Type':'application/json'}}));};
  /* 입장 코드의 사용이 중지되면 열어 둔 시연 화면도 닫음: 1분마다 실제 서버에 입장 상태만 확인 */
  if(visit)setInterval(()=>{if(document.hidden)return;of('/api/g/cfg',{credentials:'same-origin'}).then(r=>r.status===401?r.json():null).then(j=>{if(j&&j.gate)location.reload();}).catch(()=>{});},60e3);
  window.__demo={start,end(){try{sessionStorage.removeItem('sdVela');sessionStorage.setItem('sdVelaX','1');['sdLang','sd-fz'].forEach(k=>sessionStorage.removeItem('sdVelaK:'+k));}catch(e){}const go=()=>{location.href=location.pathname;};if(visit)of('/api/g/gate/out',{method:'POST',credentials:'same-origin',headers:{'X-G':'1','Content-Type':'application/json'},body:'{}'}).then(go,go);else go();}};
})();
