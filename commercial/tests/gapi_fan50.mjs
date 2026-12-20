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
  const {onRequest}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64')+'#'+big);
  const db=new DatabaseSync(':memory:'), n=big?500:60, N=big?200:25, F=big?20:5, P=big?500:124;
  const run=(s,...b)=>db.prepare(s).run(...b), one=s=>Object.values(db.prepare(s).get())[0];
  let calls=0, cut=false, hit=0, cookie='', queue=[], mock=null;
  let race=null;
  const tick=()=>{if(++calls>50)throw Error('limit')};
  const stmt=(sql,b=[])=>({sql,bind:(...v)=>stmt(sql,v.map(x=>x??null)),
    first(){tick();return db.prepare(sql).get(...b)??null},
    all(){tick();const r={results:db.prepare(sql).all(...b)};
      if(race && sql.startsWith('SELECT * FROM hr_moves WHERE applied=0'))
        return new Promise(done=>{race.push(()=>done(r));if(race.length===2)race.forEach(f=>f())});
      return r},
    run(inner=false){if(!inner)tick();return {meta:run(sql,...b)}}});
  const GDB={prepare:stmt,batch(list){
    tick(); db.exec('BEGIN');
    try{
      const rs=list.map(x=>x.run(true));
      if(cut && list.some(x=>/INSERT INTO msgs|UPDATE hr_moves SET applied=3/.test(x.sql))){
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
  db.close();
}
