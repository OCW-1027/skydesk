// commercial/에서 SQLITE_C=/.../sqlite3.c node tests/load_day.mjs
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { resolve, dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'

// SQLite amalgamation으로 방문 수 계측기만 임시 빌드. 가상 SQL은 메모리 파이프로만 보낸다.
assert(process.env.SQLITE_C,'set SQLITE_C to sqlite3.c')
const src=resolve(process.env.SQLITE_C), dir=mkdtempSync(join(tmpdir(),'sd-day-')), exe=join(dir,'scan')
process.on('exit',()=>rmSync(dir,{recursive:true,force:true}))
const helper=join(dir,'count.c')
writeFileSync(helper,String.raw`
#include <stdio.h>
#include <stdlib.h>
#include <sqlite3.h>
int main(void){
 sqlite3 *db; char *s=NULL; size_t cap=0; long long n[256]={0};
 if(sqlite3_open(":memory:",&db))return 1;
 while(getdelim(&s,&cap,0,stdin)>0){
  int route,first,changes,off,rc; sqlite3_stmt *p=NULL;
  if(sscanf(s,"%d %d %d %n",&route,&first,&changes,&off)!=3||route<0||route>=256)return 2;
  if(sqlite3_prepare_v2(db,s+off,-1,&p,NULL)!=SQLITE_OK||!p)return 3;
  do{rc=sqlite3_step(p);}while(rc==SQLITE_ROW&&!first);
  if(rc!=SQLITE_ROW&&rc!=SQLITE_DONE)return 4;
  sqlite3_int64 v;
  for(int i=0;sqlite3_stmt_scanstatus(p,i,SQLITE_SCANSTAT_NVISIT,&v)==0;i++){
   if(v<0)return 5;
   n[route]+=v;
  }
  sqlite3_finalize(p);
  if(changes>=0&&sqlite3_changes(db)!=changes)return 6;
 }
 puts(sqlite3_libversion());
 for(int i=0;i<256;i++)printf("%lld\n",n[i]);
 sqlite3_close(db);free(s);return 0;
}`)
const cc=spawnSync('cc',['-O0','-DSQLITE_ENABLE_STMT_SCANSTATUS','-I',dirname(src),helper,src,'-lm','-ldl','-pthread','-o',exe])
assert.equal(cc.status,0,'check cc and SQLITE_C')
const scan=spawn(exe,[],{stdio:['pipe','pipe','inherit']})
scan.stdin.on('error',()=>{process.exitCode=1})
scan.on('exit',c=>{if(c)console.error('scan exit',c)})
let output='',index=0,start=Date.parse('2026-12-21T09:00:00+09:00'),now=start-600000
Date.now=()=>now
scan.stdout.on('data',b=>output+=b)
const closed=once(scan,'close'), db=new DatabaseSync(':memory:'), stats=[{path:'fixture',calls:0,w:0,b:0}]
const sql=(q,args=[],how='run')=>{
 const st=db.prepare(q), v=st[how](...args)
 const dml=/^\s*(INSERT|UPDATE|REPLACE|DELETE)\b/i.test(q)
 const n=dml?Number(how==='run'?v.changes:db.prepare('SELECT changes() n').get().n):-1
 assert(Number.isSafeInteger(n))
 if(n>0)stats[index].w+=n
 scan.stdin.write([index,+(how==='get'),n,st.expandedSQL].join(' ')+'\0')
 return v
}
const stmt=(q,args=[])=>({
 bind:(...a)=>stmt(q,a.map(x=>typeof x==='boolean'?+x:x??null)),
 first:()=>sql(q,args,'get')??null,
 all:()=>({results:sql(q,args,'all')}),
 run:()=>({meta:{changes:sql(q,args).changes}})
})
const GDB={prepare:stmt,batch(list){
 sql('BEGIN')
 try{const out=list.map(s=>s.run());sql('COMMIT');return out}
 catch(e){sql('ROLLBACK');throw e}
}}
const {onRequest}=await import('data:text/javascript;base64,'+readFileSync('server/garrula_api.js').toString('base64'))
const origin='https://local.test', people=[], boss={}, fresh=()=>randomUUID()+'Z7!'
globalThis.fetch=async()=>{throw Error('network disabled')}
let count=false
async function call(u,path,body){
 const method=body?'POST':'GET', key=method+' '+path.split('?')[0].replace(/docs\/[^/]+\/act/,'docs/:id/act')
 index=count?stats.findIndex(x=>x.path===key):0
 if(index<0)index=stats.push({path:key,calls:0,w:0,b:0})-1
 const h={Origin:origin,'X-G':'1','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.'+(u.i||20)}
 if(u.cookie)h.Cookie=u.cookie
 const jobs=[],request=new Request(origin+'/api/g/'+path,{method,headers:h,body:JSON.stringify(body)})
 const r=await onRequest({request,env:{GDB},waitUntil:p=>jobs.push(p)})
 await Promise.all(jobs)
 const bytes=await r.arrayBuffer()
 const data=JSON.parse(new TextDecoder().decode(bytes))
 if(!r.ok||data.ok===false)throw Error(key+' '+r.status)
 const cookie=r.headers.get('set-cookie')
 if(cookie)u.cookie=cookie.split(';')[0]
 const row=stats[index];row.calls++;row.b+=bytes.byteLength
 if(scan.stdin.destroyed)throw Error('scan stopped')
 if(scan.stdin.writableNeedDrain)await once(scan.stdin,'drain')
 return data
}
async function day(){
 await call(boss,'setup',{lid:'lead',nm:'가상담당',pw:fresh()})
 for(let i=1;i<=10;i++){
  const u={i,lid:'user'+i,pw:fresh(),ev:0,cv:''}
  const a=await call(boss,'admin/users',{lid:u.lid,nm:'시험직원'+i})
  await call(u,'login',{lid:u.lid,pw:a.tmp})
  await call(u,'pw',{old:a.tmp,pw:u.pw})
  await call(u,'logout',{})
  people.push({...u,cookie:'',id:a.id})
 }
 for(let i=0;i<1730;i++)sql("INSERT INTO users(id,lid,nm,bot,demo,seen) VALUES(?,?,?,1,2,0)",['v'+i,'v'+i,'가상승무'+i])
 for(let i=0;i<1000;i++)sql("INSERT INTO msgs(id,ch,uid,t,ev,body) VALUES(?,'all',?,?,?,?)",['m'+i,people[0].id,now+i,now+i,'시험'])
 now=start;count=true
 for(const u of people){await call(u,'login',{lid:u.lid,pw:u.pw});await call(u,'me')}
 const [a,b]=people, dm=await call(a,'dm',{uids:[b.id]})
 for(let t=0;t<28800;t++){
  now=start+t*1000
  const chat=t>=7200&&t<10800,hidden=t>=14400&&t<18000
  if(t%600===90)await call(a,'msgs',{ch:dm.id,x:'가상 글 '+t})
  if(t%900===60){await call(boss,'crew/alerts');await call(boss,'crew/hrconf')}
  if(t===3600||t===21600){
   await call(a,'apv/forms')
   const d=await call(a,'apv/docs',{form:'f_exp',ttl:'가상 결재',body:{amt:10000,use:'시험'},line:[{kind:'apv',uids:[b.id]}]})
   await call(b,'apv/docs?box=todo')
   const z=await call(b,'apv/docs/'+d.id+'/act',{act:'ok'})
   assert.equal(z.doc.st,'done')
  }
  // bc_* 저장과 이어 받기 일정도 이곳에 call로 추가
  if(t%(chat?3:hidden?60:10))continue
  for(const u of people){
   const p=new URLSearchParams({ev:String(u.ev),cv:u.cv,idle:String(+hidden)})
   if(chat)p.set('open',u===a||u===b?dm.id:'all')
   const r=await call(u,'sync?'+p)
   assert(!r.more);u.ev=r.ev;u.cv=r.cv
  }
 }
 scan.stdin.end();assert.equal((await closed)[0],0)
 const [version,...rows]=output.trim().split('\n')
 assert.equal(rows.length,256)
 assert.equal(stats.find(x=>x.path==='GET sync').calls,34200)
 console.log('로컬 SQLite 기준 — D1 실측 아님',db.prepare('SELECT sqlite_version() v').get().v,version)
 console.log('path | calls | visits | changes | bytes')
 const total=[0,0,0,0]
 stats.map((x,i)=>({...x,v:+rows[i]})).slice(1).sort((x,y)=>y.calls-x.calls).forEach(x=>{
  const ns=[x.calls,x.v,x.w,x.b];ns.forEach((v,k)=>total[k]+=v)
  console.log([x.path,...ns].join(' | '))
 })
 console.log(['TOTAL',...total].join(' | '))
 db.close()
}
day().catch(e=>{scan.kill();console.error('실패',stats[index]?.path,e.name);process.exitCode=1})
