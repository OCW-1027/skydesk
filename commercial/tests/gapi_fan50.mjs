// node tests/gapi_fan50.mjs — 외부 전송 없이 51번째 호출 거절
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
Date.now=()=>Date.parse('2026-12-20T03:00:00Z');
globalThis.fetch=()=>{throw Error('offline')};
const src=readFileSync(new URL('../server/garrula_api.js',import.meta.url),'utf8')
  .replace('function pushKey(env) {',"$& if(env.mock)return {tag:'local'};")
  .replace('function pushOne(R, key, sub, note, t) {',"$& if(R.env.mock)return R.env.mock(sub.id);");

for(const big of [false,true]){
  const wide=big&&process.env.FAN_STRESS==='1'; // 메모리에서만 한도를 넓힌다
  const {onRequest}=await import('data:text/javascript;base64,'+Buffer.from(wide?src
    .replace('APV_MAXP = 30','APV_MAXP = 120').replace('uids.length > 10','uids.length > 50')
    .replace('n > 30)) return E(\'반복','n > 365)) return E(\'반복')
    .replace('(rep ? n : 1) > 60','(rep ? n : 1) > 400').replace(')+?<=60',')+?<=400'):src).toString('base64')+'#'+big);
  const db=new DatabaseSync(':memory:'), n=big?500:60, N=big?200:25, F=big?20:5, P=big?500:124;
  const run=(s,...b)=>db.prepare(s).run(...b), one=s=>Object.values(db.prepare(s).get())[0];
  let calls=0, cut=false, hit=0, cookie='', queue=[], mock=null;
  let race=null;
  const tick=()=>{if(++calls>50)throw Error('limit')};
  const stmt=(sql,b=[])=>({sql,bind:(...v)=>stmt(sql,v.map(x=>x??null)),
    first(){tick();return db.prepare(sql).get(...b)??null},
    all(){tick();const r={results:db.prepare(sql).all(...b)};
      if(race && sql.startsWith(race.dg?'SELECT g.uid, g.ann':'SELECT * FROM hr_moves WHERE applied=0'))
        return new Promise(done=>{race.push(()=>done(r));if(race.length===2)race.forEach(f=>f())});
      return r},
    run(inner=false){if(!inner)tick();return {meta:run(sql,...b)}}});
  const GDB={prepare:stmt,batch(list){
    tick(); db.exec('BEGIN');
    try{
      const rs=list.map(x=>x.run(true));
      if(cut && list.some(x=>/INSERT INTO res_books|INSERT INTO msgs|UPDATE hr_moves SET applied=3/.test(x.sql))){
        hit++; throw Object.assign(Error('cut'),{stack:'test cut'});
      }
      db.exec('COMMIT');return rs;
    }catch(e){db.exec('ROLLBACK');throw e}
  }};
  async function api(path,b,code=200){
    calls=0;
    const origin='https://test.invalid', request=new Request(origin+'/api/g/'+path,{
      method:b?'POST':'GET',body:b?JSON.stringify(b):undefined,
      headers:{Origin:origin,Cookie:cookie,'X-G':'1','Content-Type':'application/json'}});
    const r=await onRequest({request,env:{GDB,mock},waitUntil(p){queue.push(p)}});
    await Promise.all(queue.splice(0));
    cookie=r.headers.get('set-cookie')?.split(';')[0]||cookie;
    assert.equal(r.status,code,path+' '+r.status);
    assert.ok(calls<=45,path+' '+calls);return r.json();
  }
  await api('setup',{lid:'localtest',nm:'가상담당',dept:'시험팀',pw:crypto.randomUUID()});
  const me=one('SELECT id FROM users WHERE mk=1');
  const count=t=>one('SELECT count(*) FROM '+t);
  async function check(path,b,num,sql,delta){
    const m=count('msgs'), v=one(sql), q=count("meta WHERE k GLOB 'fan:*'"), h=hit;
    cut=true;await api(path,b,path.startsWith('sync')?200:500);cut=false;assert.equal(hit,h+1);   // sync는 발령 반영이 끊겨도 200(반영 0건)
    assert.deepEqual([count('msgs'),one(sql),count("meta WHERE k GLOB 'fan:*'")],[m,v,q]);
    await api(path,b);assert.equal(one(sql),v+delta,path);assert.equal(count('msgs')-m,num,path);
    console.log('ok',path,n,'calls',calls,'msgs',num);
    const after=count('msgs');
    if (path!=='admin/org' && b) {
      await api(path,b,path.endsWith('remind')?429:/pay|pairs/.test(path)?409:200);
      assert.equal(count('msgs'),after);
    }
  }
  const range=k=>Array.from({length:k},(_,i)=>i);
  const org={rows:range(n).map(i=>({nm:'가상'+i,lid:'test'+i,dept:'시험팀',hq:'본부'}))};
  await check('admin/org',org,n+1,'SELECT count(*) FROM users',n);
  const om=count('msgs');await api('admin/org',org);assert.equal(count('msgs'),om);
  const ids=db.prepare("SELECT id FROM users WHERE lid LIKE 'test%' ORDER BY lid").all().map(r=>r.id);
  for(const i of range(N))run("INSERT INTO hr_moves(id,uid,d,kind,chg,applied,t) VALUES(?,?,'2026-12-20','fix',?,0,?)",
    'v'+i,ids[i],JSON.stringify({ttl:'연습'}),i);
  onRequest._t.G.hrDay='';
  await check('sync?ev=0',null,0,"SELECT count(*) FROM users WHERE ttl='연습'",N);
  onRequest._t.G.hrDay='';
  const a=count("audit WHERE act='hr_move'");assert.equal(a,N);
  run("UPDATE hr_moves SET applied=0 WHERE id GLOB 'v*'");
  race=[];
  const sync=()=>onRequest({request:new Request('https://test.invalid/api/g/sync?ev=0',
    {headers:{Cookie:cookie}}),env:{GDB},waitUntil(){}});
  calls=0;
  const pair=await Promise.all([sync(),sync()]);
  assert.deepEqual(pair.map(x=>x.status),[200,200]);
  assert.equal(race.length,2);race=null;
  assert.equal(count("audit WHERE act='hr_move'"),a+N);
  assert.equal(count("hr_moves WHERE applied=1 AND id GLOB 'v*'"),N);
  console.log('ok race',N,'both',calls);
  const t=Date.parse('2027-01-10T02:00Z'), H=3600000, ym='2027-01';
  for(const id of ids){
    run("INSERT INTO hr_emp(uid,job) VALUES(?,'cc') ON CONFLICT(uid) DO UPDATE SET job='cc'",id);
    run("INSERT INTO push_subs(id,uid,pk,last) VALUES(?,?,'local',?)",id,id,Date.now());
  }
  const devices=[];
  mock=id=>{tick();devices.push(id);return 201};
  function plan(k,time,month){
    run("INSERT INTO cr_pairs(id,code,s,e,ym,kind) VALUES(?,?,?,?,?,'flt')",k,k,time,time+4*H,month);
    for(const id of ids)run(`INSERT INTO wk_duties(id,uid,kind,s,e,src,ref,st,ym,pos,by_uid,t)
      VALUES(?,?,'flt',?,?,'crew',?,'plan',?,'CC',?,?)`,k+id,id,time,time+4*H,k,month,me,Date.now());
  }
  plan('JAN',t,ym);
  await check('crew/month',{ym,act:'pub'},n,"SELECT count(*) FROM wk_duties WHERE st='pub'",n);
  assert.equal((await api('sync?ev=0')).fan,1);
  let pages=0,max=0;
  do{const j=await api('push/drain',{});pages++;max=Math.max(max,calls);if(!j.more)break}while(pages<30);
  assert.equal(devices.length,n);assert.deepEqual(new Set(devices),new Set(ids));
  console.log('ok drain',n,pages,max);
  run("UPDATE wk_duties SET o_s=s-600000 WHERE st='pub'");
  await check('crew/chg/remind',{ym},n,"SELECT count(*) FROM settings WHERE k='crew_rm_2027-01'",1);
  await api('crew/chg/remind',{ym},429);
  const next=t+31*24*H;
  plan('FEB',next,'2027-02');
  await check('crew/publish',{from:next,to:next+24*H},n,"SELECT count(*) FROM wk_duties WHERE st='pub'",n);
  run("INSERT INTO apv_docs(id,st,by_uid,ttl,sec,extra) VALUES('unit','done',?,'연습','line','{}')",me);
  for(let i=0;i<n;i+=200){
    const b={uids:ids.slice(i,i+200)}, p='gw/docs/unit/circ';
    await check(p,b,b.uids.length,"SELECT count(*) FROM gw_circ",b.uids.length);
    const m=count('msgs');await api(p,b);assert.equal(count('msgs'),m);
  }
  run("INSERT INTO pay_runs(id,ym,kind,st,cfg,rev) VALUES('p',?,'reg','done',?,4)",ym,'{"jp":{}}');
  for(const i of range(P)){
    if(!ids[i])run("INSERT INTO users(id,nm) VALUES(?,?)",'p'+i,'연습'+i);
    run("INSERT INTO pay_slips(run,uid,data) VALUES('p',?,'{}')",ids[i]||'p'+i);
  }
  await check('pay/runs/p/open',{rev:4},P,"SELECT count(*) FROM pay_runs WHERE st='open'",1);
  run("DELETE FROM wk_duties WHERE ref='JAN' AND uid NOT IN (SELECT value FROM json_each(?))",JSON.stringify(ids.slice(0,F)));
  await check('crew/pairs/JAN',{code:'JAN',rev:one(`SELECT rev FROM cr_pairs WHERE id='JAN'`),kind:'flt',need:{CC:F},s:t-H,e:t+3*H,acType:'A333',
    legs:[{fl:'TW01',from:'ICN',to:'NRT',dep:t,arr:t+2*H}]},F,
    `SELECT count(*) FROM wk_duties WHERE s=${t-H}`,F);
  const jobs=()=>count("meta WHERE k GLOB 'fan:*'");
  run("DELETE FROM meta WHERE k GLOB 'fan:*'");
  async function atomic(path,b,sql,delta,mc,replay=200){
    const snap=()=>[one(sql),count('msgs'),jobs(),devices.length], before=snap(), h=hit;
    cut=true;const x=await api(path,b,b?500:200);cut=false;
    if(!b)assert.equal(x.delegPending,1);
    assert.equal(hit,h+1);assert.deepEqual(snap(),before);
    const c=calls, k=devices.length;
    const y=await api(path,b), v=snap(), sends=devices.length-k;
    assert.deepEqual(v.slice(0,2),[before[0]+delta,before[1]+mc]);
    const total=calls;
    await api(path,b,replay);assert.deepEqual(snap(),v);
    console.log('ok',path,n,'cut',c,'db',total-sends,'push',sends,'retry',calls,'msgs',mc);
    return y;
  }
  async function channel(path,b,replay){
    devices.length=0;
    run("UPDATE push_subs SET n=0");
    const y=await atomic(path,b,'SELECT count(*) FROM msgs',1,1,replay);
    assert.equal(jobs()+devices.length,n);
    let max=0,pages=0;
    while(jobs() && ++pages<=24){await api('push/drain',{});max=Math.max(max,calls)}
    assert.equal(jobs(),0);assert.equal(devices.length,n);
    assert.deepEqual(new Set(devices),new Set(ids));
    console.log('ok drain',n,pages,max);
    return y.id;
  }
  const ch=await channel('chans',{nm:'채널',kind:'priv',mem:ids},400);
  const ch2=(await api('chans',{nm:'초대',kind:'priv'})).id;
  await channel('chans/'+ch2+'/invite',{uids:ids});
  await channel('msgs',{ch,x:'@채널 확인',ment:['*'],req:'first'});
  run("INSERT OR REPLACE INTO push_prefs(uid,chp) SELECT id,1 FROM users");
  await channel('msgs',{ch,x:'일반',req:'second'});
  run("DELETE FROM brd_boards");
  const B=big?300:60;
  for(const i of range(B))run("INSERT INTO brd_boards(id,nm) VALUES(?,?)",'b'+i,'연습'+i);
  assert.equal((await api('brd/boards')).rows.length,B);
  console.log('ok boards',B,calls);
  function pending(id,seat,x={}){
    run(`INSERT INTO apv_docs(id,st,form,fnm,ttl,by_uid,cur,u,spec,extra)
      VALUES(?,'run','f_gian','연습','제목',?,1,?,'{}',?)`,id,ids.at(-1),Date.now(),JSON.stringify(x));
    run("INSERT INTO apv_steps(doc,no,kind,rule) VALUES(?,1,'apv','all')",id);
    run("INSERT INTO apv_acts(doc,no,uid,st) VALUES(?,1,?,'wait')",id,seat);
  }
  const A=big?200:20,C=big?200:30;
  pending('finish',me,{recvU:ids.slice(0,A),ccU:ids.slice(A,A+C)});
  await atomic('apv/docs/finish/act',{act:'ok'},"SELECT count(*) FROM apv_docs WHERE id='finish' AND st='done'",1,A+C+1,409);
  assert.equal(count("gw_recv WHERE doc='finish'"),A);
  assert.equal(count("gw_circ WHERE doc='finish'"),C);
  assert.equal(jobs(),A+C);
  for(const i of range(N))pending('im'+i,me);
  await atomic('apv/deleg',{to:ids[0],until:Date.now()+H},'SELECT count(*) FROM apv_deleg',1,N);
  assert.equal(jobs(),A+C+N);
  function due(prefix){
    for(const i of range(N)){
      pending(prefix+i,ids[i]);
      run('INSERT OR REPLACE INTO apv_deleg VALUES(?,?,?,?,0,?)',ids[i],me,Date.now()-1,Date.now()+H,Date.now());
    }
  }
  due('due');
  await atomic('sync?ev=0',null,'SELECT count(*) FROM apv_deleg WHERE ann=1',N,N);
  due('race');
  const before=count('msgs');calls=0;race=[];race.dg=true;
  const both=await Promise.all([sync(),sync()]);
  assert.deepEqual(both.map(x=>x.status),[200,200]);assert.equal(race.length,2);
  assert.equal(count('msgs')-before,N);assert.equal(count('apv_deleg WHERE ann=0'),0);
  console.log('ok deleg race',N,calls);
  race=null;
  for(const i of range(N))pending('again'+i,ids[1]);
  run('UPDATE apv_deleg SET ann=0 WHERE uid=?',ids[1]);
  await atomic('sync?ev=0',null,'SELECT count(*) FROM apv_deleg WHERE ann=1',1,N);
  pending('tail',me);
  for(const i of [2,3,4]){
    run("INSERT INTO apv_steps VALUES('tail',?,'ref','all')",i);
    for(const x of ids.slice((i-2)*10,Math.min(29,(i-1)*10)))
      run("INSERT INTO apv_acts(doc,no,uid,st) VALUES('tail',?,?,'wait')",i,x);
  }
  await atomic('apv/docs/tail/act',{act:'ok'},"SELECT count(*) FROM apv_acts WHERE doc='tail' AND st='ok'",30,30,409);
  pending('leave',me);
  run("UPDATE apv_docs SET form='f_leave',body=? WHERE id='leave'",JSON.stringify({from:'2027-01-10',to:'2027-01-10'}));
  run("INSERT INTO wk_duties(id,uid,kind,s,e,src,ref,st,ym) VALUES('over',?,'flt',?,?,'crew','flt','pub',?)",ids.at(-1),t,t+H,ym);
  for(const x of ids.slice(0,20))
    run("INSERT INTO acl(id,sys,lvl,wk,who,scope) VALUES(?,'crew',3,'u',?,'all')",x,x);
  await atomic('apv/docs/leave/act',{act:'ok'},"SELECT count(*) FROM wk_duties WHERE ref='leave'",1,21,409);
  run('DELETE FROM apv_deleg');
  run('UPDATE push_subs SET n=0');
  run("UPDATE users SET pw_hash=hex(randomblob(32)),role='E' WHERE lid LIKE 'test%'");
  const w=wide?50:10, d={form:'f_gian',ttl:'검증',body:{body:{b:[{t:'p',x:['의견']}]}},
    recvU:ids.slice(-A-C,-C),ccU:ids.slice(-C)};
  const draft=(k,line)=>atomic('apv/docs',{...d,reqId:'test-request-'+k,line},
    'SELECT count(*) FROM apv_docs',1,line.reduce((n,s)=>n+s.uids.length,0));
  const first=await draft('first',[{kind:'apv',uids:ids.slice(0,w)}]);
  assert.equal(first.doc.steps[0].acts.length,w);
  assert.deepEqual(one(`SELECT json_array_length(extra,'$.recvU') FROM apv_docs WHERE id='${first.id}'`),A);
  await draft('ref',[0,10].map(i=>({kind:'ref',uids:ids.slice(i,i+10)})).concat({kind:'apv',uids:[ids[21]]}));
  pending('mid',me);
  run("INSERT INTO apv_steps VALUES('mid',2,'apv','all')");
  for(const id of ids.slice(0,w))run("INSERT INTO apv_acts(doc,no,uid,st) VALUES('mid',2,?,'wait')",id);
  await atomic('apv/docs/mid/act',{act:'ok',no:1},"SELECT cur FROM apv_docs WHERE id='mid'",1,w,409);
  for(const x of ids.slice(0,big?200:60))run("INSERT INTO acl(id,sys,lvl,wk,who,scope) VALUES(?,'hr',3,'u',?,'all')",'hr'+x,x);
  const leave={form:'f_leave',ttl:'시험',body:{kind:'경조 휴가',from:'2027-01-10',to:'2027-01-10',why:'연습'}};
  const line=await api('apv/line',leave);
  assert.equal(line.steps[0].uids.length,3);console.log('ok self',calls);
  await atomic('apv/docs',{...leave,reqId:'test-request-self'},"SELECT count(*) FROM apv_docs WHERE st='done'",1,4);
  const item=(await api('res/items',{nm:'연습실',kind:'room'})).id, times=wide?365:30;
  const book={item,s:t-19*864e5,e:t-19*864e5+H,ttl:'연습',rep:{every:'d',n:times}};
  for(let i=6;i<30;i++)run("INSERT INTO res_books(id,item,uid,s,e,st) VALUES(?,?,?,?,?,'ok')",
    'book'+i,item,ids[0],book.s+i*864e5,book.e+i*864e5);
  assert.equal((await api('res/books',book,409)).miss.length,24);assert.equal(count('res_books'),24);
  console.log('ok conflict',times,calls);
  run('DELETE FROM res_books');
  cut=true;await api('res/books',book,500);cut=false;assert.equal(count('res_books'),0);
  const stop=calls;assert.equal((await api('res/books',book)).books.length,times);
  const cost=calls; await api('res/books',book,times===365?429:409);assert.equal(count('res_books'),times);
  console.log('ok reserve',times,stop,cost,calls);
  const size=big?2000:900;
  run("INSERT INTO pay_runs(id,ym,kind,st,cfg,year,rev,n) VALUES('jb','2026-12','bon','draft','{}',2026,1,?)",size);
  for(let i=0;i<size;i++)run("INSERT INTO pay_slips(run,uid,data) VALUES('jb',?,?)",'jp'+i,JSON.stringify({res:{cur:'JPY'},ctx:{}}));
  await api('pay/runs/jb/req',{rev:1});
  console.log('ok JP',size,calls);
  await api('pay/runs/jb/req',{rev:1},409);
  onRequest._t.G.hrDay='';
  run("UPDATE hr_moves SET applied=0 WHERE id='v0'");
  cut=true;
  for(const warn of [false,true]){
    await api('sync?ev=0');
    assert.deepEqual((await api('hr/list')).lag,{n:1,d:'2026-12-20',warn});
  }
  cut=false;await api('sync?ev=0');assert.equal((await api('hr/list')).lag,null);
  console.log('ok hrLag');
  db.close();
}
